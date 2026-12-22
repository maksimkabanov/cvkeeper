import axios from "axios";

/** A file made in the page, for the user to keep. */
export type ReadyFile = {
  name: string;
  blob: Blob;
  /** Downloads the same file from an address of the server, if it has one. */
  open?: () => Promise<void>;
};

/** How a browser inside an app can give a file to the user. */
export type Handover = "share" | "open" | "none";

type Sharing = Partial<Pick<Navigator, "share" | "canShare">>;

/** What the share menu of the system takes. */
export const shareOf = ({ name, blob }: ReadyFile): ShareData => ({
  files: [new File([blob], name, { type: blob.type })],
});

export function handoverOf(file: ReadyFile, browser: Sharing): Handover {
  if (browser.share && browser.canShare?.(shareOf(file))) return "share";
  return file.open ? "open" : "none";
}

/** The user closed the share menu, or it is open already: not a failure. */
export const isShareCancelled = (error: unknown): boolean =>
  error instanceof Error && ["AbortError", "InvalidStateError"].includes(error.name);

/** The server no longer has the file: only making it again helps. */
export const isFileGone = (error: unknown): boolean =>
  axios.isAxiosError(error) && error.response?.status === 404;
