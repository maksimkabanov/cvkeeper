import { createContext, useContext } from "react";
import type { Anonymous } from "../company/use-anonymous-resume";
import type { Links, ResumeLink } from "./api";

export type ShareRequest = {
  profileId: string;
  /** The profile has changes on the screen that are not saved, so readers do not see them. */
  unsaved?: boolean;
  /** A new link starts anonymous, as the pages it is asked from. */
  anonymous?: Anonymous;
};

export type ResumeLinksContext = {
  /** All of them, the latest change first; undefined until they are loaded. */
  links: Links | undefined;
  /** The last request for them failed. */
  failed: boolean;
  /** Changes the known links after a change the user made. */
  update: (change: (items: ResumeLink[]) => ResumeLink[]) => void;
  /** The links of a profile; none while they are not loaded. */
  linksOf: (profileId: string) => ResumeLink[];
  /**
   * The links as they are now, also those made on another device. Never rejects and does not wait long: without an
   * answer they are the ones known so far.
   */
  latestLinks: () => Promise<Links>;
  /** Asks for the links again, after a change that may have closed some. */
  reload: () => void;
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
