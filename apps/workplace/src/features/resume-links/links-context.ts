import { createContext, useContext } from "react";
import type { Links, ResumeLink } from "./api";

export type ShareRequest = {
  profileId: string;
  /** The profile has changes on the screen that are not saved, so readers do not see them. */
  unsaved?: boolean;
};

export type ResumeLinksContext = {
  /** The links of a profile; none while they are not loaded. */
  linksOf: (profileId: string) => ResumeLink[];
  /**
   * The links as they are now, also those made on another device. Never rejects and does not wait long: without an
   * answer they are the ones known so far.
   */
  latestLinks: () => Promise<Links>;
  /** Deletes all links of a profile; rejects when one of them may still be open. */
  deleteLinksOf: (profileId: string) => Promise<void>;
  /** Asks for the links again, after a change that may have closed some. */
  reload: () => void;
  /** Opens the window with the links of a profile, where one is made too. */
  share: (request: ShareRequest) => void;
  /** Shown now: a dialog under it must not close on Escape as well. */
  sharing: boolean;
};

export const LinksContext = createContext<ResumeLinksContext | undefined>(undefined);

export function useResumeLinks(): ResumeLinksContext {
  const context = useContext(LinksContext);
  if (!context) throw new Error("useResumeLinks needs a ResumeLinksProvider");
  return context;
}
