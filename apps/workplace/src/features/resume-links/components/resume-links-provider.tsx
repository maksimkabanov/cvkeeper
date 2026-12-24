import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert, Button, Center, Loader } from "@mantine/core";
import { ResumeLinksService } from "@repo/api-client";
import { Modal } from "../../windows/windows";
import { statusOf } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { resumeLinks, type Links, type ResumeLink } from "../api";
import { LinksContext, type ShareRequest } from "../links-context";
import { ShareLinks } from "./share-links";

/**
 * Above the dialog that prints (200), which it opens from, and below the lists that open from fields (300), as the
 * look of a link is chosen in a window over this one (`LinkLookDialog`).
 */
const Z_INDEX = 250;

/** A save that asks for the links first must not hang on them. */
const LATEST_TIMEOUT_MS = 3_000;

/** Holds the user's links and the window that makes and changes them, which any page opens with `useResumeLinks`. */
export function ResumeLinksProvider({ children }: { children: ReactNode }) {
  const { tr } = useProfileT();
  const [loaded, setLoaded] = useState<Links>();
  const [failed, setFailed] = useState(false);
  const [opened, setOpened] = useState(false);
  /** Stays while the window closes, so its content does not change on the way. */
  const [request, setRequest] = useState<ShareRequest>();

  /** Grows with every request and change: an answer asked for before the last one is out of date. */
  const version = useRef(0);

  /** The answer of the api, or `undefined` when it fails. */
  const load = useCallback(async (): Promise<Links | undefined> => {
    const asked = ++version.current;
    setFailed(false);
    try {
      const { items, blocked } = await resumeLinks();
      if (asked === version.current) setLoaded({ items, blocked });
      return { items, blocked };
    } catch {
      if (asked === version.current) setFailed(true);
      return undefined;
    }
  }, []);
  const reload = useCallback(() => void load(), [load]);
  useEffect(reload, [reload]);

  const share = useCallback(
    (next: ShareRequest) => {
      setRequest(next);
      setOpened(true);
      // Another device or an admin may have changed them
      reload();
    },
    [reload],
  );

  const linksOf = useCallback(
    (profileId: string) => loaded?.items.filter((link) => link.profileDataId === profileId) ?? [],
    [loaded],
  );
  const update = useCallback((change: (items: ResumeLink[]) => ResumeLink[]) => {
    version.current++;
    setLoaded((current) => current && { ...current, items: change(current.items) });
  }, []);
  const latestLinks = useCallback(async () => {
    const late = new Promise<undefined>((resolve) => {
      setTimeout(() => resolve(undefined), LATEST_TIMEOUT_MS);
    });
    return (await Promise.race([load(), late])) ?? loaded ?? { items: [], blocked: false };
  }, [load, loaded]);
  const deleteLinksOf = useCallback(
    async (profileId: string) => {
      // Asked for anew: one made on another device would stay open
      const { items: links } = await resumeLinks();
      for (const { id, profileDataId } of links) {
        if (profileDataId !== profileId) continue;
        try {
          await ResumeLinksService.resumeLinksControllerRemove(id);
        } catch (error) {
          // Already deleted on another device
          if (statusOf(error) !== 404) throw error;
        }
        update((items) => items.filter((link) => link.id !== id));
      }
    },
    [update],
  );

  const context = useMemo(
    () => ({ linksOf, latestLinks, deleteLinksOf, reload, share, sharing: opened }),
    [linksOf, latestLinks, deleteLinksOf, reload, share, opened],
  );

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
