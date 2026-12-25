export type Frame = { image: string; time: number };
export const MAX_BYTES = 1024 * 1024 * 1024;
export const MAX_SECONDS = 5 * 60;
const MAX_DIM = 960;
const QUALITY = 0.75;
const MAX_FRAMES = 12;

export class MediaError extends Error {}

function isHeic(f: File) {
  return /heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name);
}

function draw(src: CanvasImageSource, w: number, h: number): string {
  if (!w || !h) throw new MediaError("This file has no visible picture we could read.");
  const s = Math.min(1, MAX_DIM / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * s);
  c.height = Math.round(h * s);
  const ctx = c.getContext("2d");
  if (!ctx) throw new MediaError("Your browser could not prepare the image.");
  ctx.drawImage(src, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", QUALITY);
  if (!url.startsWith("data:image/jpeg")) throw new MediaError("Your browser could not convert this image.");
  return url;
}

function waitFor(el: HTMLMediaElement, ev: string, ms: number, msg: string) {
  return new Promise<void>((res, rej) => {
    const t = window.setTimeout(() => { cleanup(); rej(new MediaError(msg)); }, ms);
    const ok = () => { cleanup(); res(); };
    const bad = () => { cleanup(); rej(new MediaError("This video format isn't supported by this browser. Try an MP4 or MOV recorded on the phone camera.")); };
    function cleanup() { clearTimeout(t); el.removeEventListener(ev, ok); el.removeEventListener("error", bad); }
    el.addEventListener(ev, ok, { once: true });
    el.addEventListener("error", bad, { once: true });
  });
}

export function validateFile(f: File): string | null {
  const isVid = f.type.startsWith("video/") || /\.(mov|mp4|m4v|webm)$/i.test(f.name);
  const isImg = f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name);
  if (!isVid && !isImg) return "That file isn't a photo or video. Pick a picture or a clip up to 5 minutes.";
  if (f.size > MAX_BYTES) return `That file is ${(f.size / (1024 * 1024 * 1024)).toFixed(2)} GB. The limit is 1 GB, so try a smaller file.`;
  return null;
}
export function kindOf(f: File): "photo" | "video" {
  return f.type.startsWith("video/") || /\.(mov|mp4|m4v|webm)$/i.test(f.name) ? "video" : "photo";
}

export async function photoFrame(url: string, f: File): Promise<Frame[]> {
  const img = new Image();
  try {
    await new Promise<void>((res, rej) => {
      const t = setTimeout(() => rej(new MediaError("The photo took too long to open.")), 15000);
      img.onload = () => { clearTimeout(t); res(); };
      img.onerror = () => { clearTimeout(t); rej(new MediaError(isHeic(f) ? "This HEIC photo can't be opened in this browser. On iPhone, set Camera > Formats to Most Compatible, or take a screenshot of the photo and upload that." : "We couldn't open this photo. Try a JPEG or PNG.")); };
      img.src = url;
    });
    return [{ image: draw(img, img.naturalWidth, img.naturalHeight), time: 0 }];
  } finally {
    img.removeAttribute("src");
  }
}

export async function videoFrames(url: string, onProgress: (done: number, total: number) => void): Promise<Frame[]> {
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  v.setAttribute("playsinline", "");
  v.setAttribute("webkit-playsinline", "");
  try {
    v.src = url;
    v.load();
    await waitFor(v, "loadedmetadata", 15000, "The video took too long to open. Try a shorter clip.");
    let dur = v.duration;
    if (!Number.isFinite(dur)) {
      // Some recordings report Infinity until we seek far ahead.
      v.currentTime = 1e7;
      await waitFor(v, "seeked", 8000, "We couldn't read this video's length.").catch(() => undefined);
      dur = v.duration;
      if (!Number.isFinite(dur) || dur <= 0) dur = Math.max(v.currentTime, 0);
    }
    if (!dur || !Number.isFinite(dur)) throw new MediaError("We couldn't read this video's length. Try recording again.");
    if (dur > MAX_SECONDS) throw new MediaError(`This clip is ${Math.ceil(dur)} seconds. Please trim it to 5 minutes or less.`);
    const n = Math.max(1, Math.min(MAX_FRAMES, Math.ceil(dur)));
    const frames: Frame[] = [];
    for (let i = 0; i < n; i++) {
      const t = Math.min(dur - 0.05, ((i + 0.5) * dur) / n);
      v.currentTime = Math.max(0, t);
      try {
        await waitFor(v, "seeked", 8000, "seek");
      } catch (e) {
        if (e instanceof MediaError && e.message !== "seek") throw e;
        continue;
      }
      try {
        frames.push({ image: draw(v, v.videoWidth, v.videoHeight), time: Math.round(t * 100) / 100 });
      } catch { /* skip unreadable frame */ }
      onProgress(i + 1, n);
    }
    if (!frames.length) throw new MediaError("We couldn't pull any pictures from this video. Try recording again in good light.");
    return frames;
  } finally {
    v.removeAttribute("src");
    v.load();
  }
}
