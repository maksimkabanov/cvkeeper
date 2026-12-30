import { createContext, useContext } from "react";
import type { Anonymous } from "../company/use-anonymous-resume";

export type ShareRequest = {
  profileId: string;
  /** The profile has changes on the screen that are not saved, so readers do not see them. */
  unsaved?: boolean;
  /** A new link starts anonymous, as the pages it is asked from. */
  anonymous?: Anonymous;
};

export type ResumeLinksContext = {
  /** Opens the window with the links of a profile, where one is made too. */
  share: (request: ShareRequest) => void;
  /** The window with the links is shown. */
  sharing: boolean;
};

export const LinksContext = createContext<ResumeLinksContext | undefined>(undefined);

export function useResumeLinks(): ResumeLinksContext {
  const context = useContext(LinksContext);
  if (!context) throw new Error("useResumeLinks needs a ResumeLinksProvider");
  return context;
}
