import { useCallback, useMemo, useState, type ReactNode } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoadFailed } from "../../../components/load-failed";
import { PageLoader } from "../../../components/page-loader";
import { Modal } from "../../windows/windows";
import { useProfileT } from "../../profile-data/i18n";
import { fetchAnew, putQueryData } from "../../queries/query-changes";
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

const linksQuery = queryOptions({
  queryKey: ["links"],
  queryFn: async (): Promise<Links> => {
    const { items, blocked } = await resumeLinks();
    return { items, blocked };
  },
});

/** Holds the user's links and the window that makes and changes them, which any page opens with `useResumeLinks`. */
export function ResumeLinksProvider({ children }: { children: ReactNode }) {
  const { tr } = useProfileT();
  const client = useQueryClient();
  const { data: loaded, isError: failed } = useQuery(linksQuery);
  const [opened, setOpened] = useState(false);
  /** Stays while the window closes, so its content does not change on the way. */
  const [request, setRequest] = useState<ShareRequest>();

  /** The answer of the api, or `undefined` when it fails. */
  const load = useCallback(() => fetchAnew(client, linksQuery).catch(() => undefined), [client]);
  const reload = useCallback(() => void load(), [load]);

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
  const update = useCallback(
    (change: (items: ResumeLink[]) => ResumeLink[]) =>
      putQueryData<Links>(client, linksQuery.queryKey, (known) => known && { ...known, items: change(known.items) }),
    [client],
  );
  const latestLinks = useCallback(async () => {
    const late = new Promise<undefined>((resolve) => {
      setTimeout(() => resolve(undefined), LATEST_TIMEOUT_MS);
    });
    return (await Promise.race([load(), late])) ?? loaded ?? { items: [], blocked: false };
  }, [load, loaded]);
  const context = useMemo(
    () => ({ links: loaded, failed, update, linksOf, latestLinks, reload, share, sharing: opened }),
    [loaded, failed, update, linksOf, latestLinks, reload, share, opened],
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
          <LoadFailed title={tr("share.loadFailed")} onRetry={reload} />
        ) : (
          <PageLoader />
        )}
      </Modal>
    </LinksContext.Provider>
  );
}
