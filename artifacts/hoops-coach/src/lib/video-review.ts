import { analyzeVideoClip, type FrameInput, type PlayerSelection, type VideoEvidence } from "@workspace/api-client-react";
import { MAX_SECONDS, MediaError } from "./media";

function seek(video: HTMLVideoElement, time: number) {
  if (Math.abs(video.currentTime - time) < 0.01 && video.readyState >= 2) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => { cleanup(); reject(new MediaError("The video could not seek. Please retry.")); }, 15000);
    const done = () => { cleanup(); resolve(); };
    const cleanup = () => { clearTimeout(timer); video.removeEventListener("seeked", done); };
    video.addEventListener("seeked", done, { once: true });
    video.currentTime = time;
  });
}

function recordSegment(video: HTMLVideoElement, end: number, signal: AbortSignal): Promise<Blob> {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    throw new MediaError("Video motion review needs a current Safari or Chrome with video recording support. Update your browser, or upload a photo for a posture-only review. We won't silently substitute still frames.");
  }
  const mimeType = ["video/mp4", "video/webm;codecs=vp8", "video/webm"].find(m => MediaRecorder.isTypeSupported(m));
  if (!mimeType) throw new MediaError("This browser cannot prepare video clips. Try current Safari on your iPhone.");
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
  canvas.width = Math.max(2, Math.round(video.videoWidth * scale / 2) * 2);
  canvas.height = Math.max(2, Math.round(video.videoHeight * scale / 2) * 2);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new MediaError("Video processing is unavailable on this browser.");
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const stream = canvas.captureStream(20); // Video-only: microphone/audio never captured.
  return new Promise<Blob>((resolve, reject) => {
    let recorder: MediaRecorder;
    try { recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 900_000 }); }
    catch { stream.getTracks().forEach(t => t.stop()); reject(new MediaError("Your browser couldn't create a video clip.")); return; }
    const chunks: Blob[] = [];
    let raf = 0;
    let failure: Error | undefined;
    let finished = false;
    const finish = (error?: Error) => {
      if (finished) return;
      finished = true; failure = error;
      video.pause(); cancelAnimationFrame(raf); clearInterval(tick); clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      document.removeEventListener("visibilitychange", visibility);
      if (recorder.state !== "inactive") recorder.stop();
      else { stream.getTracks().forEach(t => t.stop()); reject(error || new MediaError("Video recording stopped unexpectedly.")); }
    };
    const abort = () => finish(new DOMException("Review cancelled", "AbortError"));
    const visibility = () => { if (document.hidden) finish(new MediaError("Keep this page open and your screen unlocked while the video is prepared. Please retry.")); };
    const paint = () => {
      if (finished) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      raf = requestAnimationFrame(paint);
    };
    const tick = setInterval(() => { if (video.currentTime >= end || video.ended) finish(); }, 40);
    const timeout = setTimeout(() => finish(new MediaError("Video playback stalled. Keep the app open and try again.")), 45000);
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onerror = () => finish(new MediaError("The browser couldn't encode this video."));
    recorder.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      if (failure) { reject(failure); return; }
      const blob = new Blob(chunks, { type: mimeType.split(";")[0] });
      // Leave room for base64 expansion, the reference JPEG and prompt under
      // the provider's 8 MB inline-request ceiling.
      if (!blob.size || blob.size > 4_500_000) reject(new MediaError("The compressed clip is too large or empty. Please try a shorter video."));
      else resolve(blob);
    };
    signal.addEventListener("abort", abort, { once: true });
    document.addEventListener("visibilitychange", visibility);
    if (signal.aborted) { finish(new DOMException("Review cancelled", "AbortError")); return; }
    recorder.start();
    paint();
    video.play().catch(() => finish(new MediaError("Video playback was blocked. Tap play on the preview, then retry.")));
  });
}

function base64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new MediaError("Couldn't read the prepared video."));
    reader.readAsDataURL(blob);
  });
}

export async function reviewVideo(
  video: HTMLVideoElement, reference: FrameInput, player: PlayerSelection, skill: string,
  signal: AbortSignal, progress: (message: string) => void,
): Promise<VideoEvidence[]> {
  const duration = video.duration;
  if (!Number.isFinite(duration) || duration <= 0 || duration > MAX_SECONDS) throw new MediaError("Use a video of 5 minutes or less.");
  const evidence: VideoEvidence[] = [];
  const rate = video.playbackRate;
  video.pause(); video.muted = true; video.playbackRate = 1;
  try {
    await seek(video, 0);
    let start = 0;
    while (start < duration - 0.02) {
      signal.throwIfAborted();
      const index = evidence.length + 1;
      progress(`Preparing video clip ${index} · ${Math.round(start)}s of ${Math.ceil(duration)}s`);
      const blob = await recordSegment(video, Math.min(start + 20, duration), signal);
      const end = Math.min(duration, video.currentTime);
      if (end <= start || end - start > 21) throw new MediaError("Video timing changed unexpectedly. Please retry without touching playback.");
      progress(`Analyzing motion · clip ${index} · ${Math.round(start)}–${Math.round(end)}s`);
      evidence.push(await analyzeVideoClip({
        data: await base64(blob), mimeType: blob.type as "video/mp4" | "video/webm",
        start, duration: end - start, reference, player, skill, consent: true,
      }, { signal }));
      start = end;
    }
    return evidence;
  } finally { video.pause(); video.playbackRate = rate; }
}
