import { createContext, useContext } from "react";
import type { ReadyFile } from "./model/handover";

export type SaveFileContext = {
  /** Gives a file to the user: a download, or a window in the browser of an app. */
  saveFile: (file: ReadyFile) => void;
  /** The window is shown: a dialog under it must not close on Escape as well. */
  handing: boolean;
};

export const FileContext = createContext<SaveFileContext | undefined>(undefined);

export function useSaveFile(): SaveFileContext {
  const context = useContext(FileContext);
  if (!context) throw new Error("useSaveFile needs a SaveFileProvider");
  return context;
}
