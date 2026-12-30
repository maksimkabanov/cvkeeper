import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Modal } from "../../windows/windows";
import { useProfileT } from "../../profile-data/i18n";
import { LinksContext, type ShareRequest } from "../links-context";
import { ShareLinks } from "./share-links";

/**
 * Above the dialog that prints (200), which it opens from, and below the lists that open from fields (300), as the
 * look of a link is chosen in a window over this one (`LinkLookDialog`).
 */
const Z_INDEX = 250;

/** Holds the window that makes and changes the links of a profile, which any page opens with `useResumeLinks`. */
export function ResumeLinksProvider({ children }: { children: ReactNode }) {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  /** Stays while the window closes, so its content does not change on the way. */
  const [request, setRequest] = useState<ShareRequest>();

  const share = useCallback((next: ShareRequest) => {
    setRequest(next);
    setOpened(true);
  }, []);
  const context = useMemo(() => ({ share, sharing: opened }), [share, opened]);

  return (
    <LinksContext.Provider value={context}>
      {children}
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={tr("share.title")}
        size="lg"
        zIndex={Z_INDEX}
        closeButtonProps={{ "aria-label": tr("share.close") }}
      >
        {/* Mounted with every opening, so it asks again: another device or an admin may have changed the links */}
        {request && <ShareLinks key={request.profileId} {...request} />}
      </Modal>
    </LinksContext.Provider>
  );
}
