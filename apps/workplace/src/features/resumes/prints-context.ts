import { createContext, useContext } from "react";
import type { PrintRequest } from "./api";

/** A resume to print, loaded when its turn comes. */
export type LoadPrint = () => Promise<{ fileName: string; request: PrintRequest }>;

export type PrintsContext = {
  /** A PDF is being made; the next one waits for it. */
  printing: boolean;
  /** Makes a PDF and gives it to the user. Never rejects: it shows what went wrong. */
  print: (fileName: string, request: PrintRequest) => Promise<void>;
  /** The same for several, which come as one ZIP. Each new one counts. With fewer left none is made, and `onStart` is not called. */
  printAll: (prints: LoadPrint[], archiveName: string, onStart: () => void) => Promise<void>;
};

export const PrintContext = createContext<PrintsContext | undefined>(undefined);

export function usePrints(): PrintsContext {
  const context = useContext(PrintContext);
  if (!context) throw new Error("usePrints needs a PrintsProvider");
  return context;
}
