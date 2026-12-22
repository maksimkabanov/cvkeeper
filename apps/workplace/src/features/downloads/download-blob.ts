/**
 * Saves a blob as a file in the browser's downloads. Browsers inside apps
 * ignore it silently: call `useSaveFile` instead.
 */
export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
