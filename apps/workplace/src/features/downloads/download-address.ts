const FRAME_LIFE_MS = 60_000;

/**
 * Downloads an attachment by its address. In a hidden frame, as going there
 * with the page itself asks about unsaved edits, and loses them where the app
 * shows the file instead of downloading it.
 */
export function downloadAddress(url: string): void {
  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.src = url;
  document.body.append(frame);
  setTimeout(() => frame.remove(), FRAME_LIFE_MS);
}
