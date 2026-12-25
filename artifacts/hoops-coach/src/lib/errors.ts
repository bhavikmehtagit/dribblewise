type ApiLike = { name: string; status: number; data: unknown };
const isApi = (e: unknown): e is ApiLike => !!e && typeof e === "object" && (e as ApiLike).name === "ApiError" && typeof (e as ApiLike).status === "number";
export function friendlyError(e: unknown): string {
  if (isApi(e)) {
    const d = e.data as { error?: string; message?: string } | null;
    const msg = d?.error || d?.message;
    if (e.status === 413) return "That clip or picture was too large to send. Try a shorter or lower-resolution upload.";
    if (e.status === 429) return "The coach is busy right now. Wait a minute, then try again.";
    if (e.status === 400) return msg ? `The review couldn't start: ${msg}` : "Something in the request wasn't accepted. Check the consent box and try again.";
    if (e.status >= 500) return "The coach service had a hiccup. Your footage wasn't saved. Please try again in a moment.";
    return msg || "The review didn't go through. Please try again.";
  }
  if (e instanceof TypeError) return "We couldn't reach the coach. Check your internet connection and try again.";
  return e instanceof Error ? e.message : "Something went wrong. Please try again.";
}
