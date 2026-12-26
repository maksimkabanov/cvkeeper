import { createContext, useContext } from "react";

/** What was refused: a profile was not saved, or not printed. */
export type NameRefusal = "save" | "print";

export type NameLimitContext = {
  /**
   * Opens the window that says why an account of a person takes no more names, and leads to company accounts. Returns
   * the reason, for the form that was refused.
   */
  tellNameLimit: (limit: number, refusal: NameRefusal) => string;
};

export const LimitContext = createContext<NameLimitContext | undefined>(undefined);

export function useNameLimit(): NameLimitContext {
  const context = useContext(LimitContext);
  if (!context) throw new Error("useNameLimit needs a NameLimitProvider");
  return context;
}
