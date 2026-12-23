import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert, Button, Center, Loader, Modal } from "@mantine/core";
import { useProfileT } from "../../profile-data/i18n";
import { resumeLinks, type ResumeLink } from "../api";
import { LinksContext, type ShareRequest } from "../links-context";
import { ShareLinks } from "./share-links";

/** Above the dialog that prints, which it opens from. */
const Z_INDEX = 300;

type Loaded = { items: ResumeLink[]; blocked: boolean };

/** Holds the user's links and the window that makes and changes them, which any page opens with `useResumeLinks`. */
export function ResumeLinksProvider({ children }: { children: ReactNode }) {
  const { tr } = useProfileT();
  const [loaded, setLoaded] = useState<Loaded>();
  const [failed, setFailed] = useState(false);
  const [opened, setOpened] = useState(false);
  const [sharing, setSharing] = useState(false);
  /** Stays while the window closes, so its content does not change on the way. */
  const [request, setRequest] = useState<ShareRequest>();

  /** Grows with every request and change: an answer asked for before the last one is out of date. */
  const version = useRef(0);

  const reload = useCallback(() => {
    const asked = ++version.current;
    setFailed(false);
    resumeLinks().then(
      ({ items, blocked }) => asked === version.current && setLoaded({ items, blocked }),
      () => asked === version.current && setFailed(true),
    );
  }, []);
  useEffect(reload, [reload]);

  const share = useCallback(
    (next: ShareRequest) => {
      setRequest(next);
      setOpened(true);
      setSharing(true);
      // Another device or an admin may have changed them
      reload();
    },
    [reload],
  );
  const close = () => {
    setOpened(false);
    // Later than the key press that closes it: a dialog under it hears the same Escape
    setTimeout(() => setSharing(false));
  };

  const linksOf = useCallback(
    (profileId: string) => loaded?.items.filter((link) => link.profileDataId === profileId) ?? [],
    [loaded],
  );
  const update = (change: (items: ResumeLink[]) => ResumeLink[]) => {
    version.current++;
    setLoaded((current) => current && { ...current, items: change(current.items) });
  };

  const context = useMemo(
    () => ({ linksOf, reload, share, sharing }),
    [linksOf, reload, share, sharing],
  );

  return (
    <LinksContext.Provider value={context}>
      {children}
      <Modal
        opened={opened}
        onClose={close}
        title={tr("share.title")}
        size="lg"
        zIndex={Z_INDEX}
        closeButtonProps={{ "aria-label": tr("share.close") }}
      >
        {loaded && request ? (
          <ShareLinks
            {...request}
            links={linksOf(request.profileId)}
            blocked={loaded.blocked}
            onChange={update}
            onStale={reload}
          />
        ) : failed ? (
          <Alert color="red" title={tr("share.loadFailed")}>
            <Button size="xs" variant="light" color="red" onClick={reload}>
              {tr("lists.retry")}
            </Button>
          </Alert>
        ) : (
          <Center py="xl">
            <Loader />
          </Center>
        )}
      </Modal>
    </LinksContext.Provider>
  );
}
