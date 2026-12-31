import { useMemo } from "react";
import { type InfiniteData, type QueryKey, skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { ResumeLinksService } from "@repo/api-client";
import { changeLists } from "../lists/change-lists";
import { type Page, useInfiniteList } from "../lists/infinite-list";
import { markProfile } from "../profile-data/mark-profile";
import { putQueryData } from "../queries/query-changes";
import type { ResumeLink } from "./api";

const FOUND = ["links", "found"];
const OF_PROFILES = ["links", "of-profile"];
/** Whether an admin stopped the user from sharing: every page of links says it. */
const BLOCKED = ["links", "blocked"];
/** What the addresses of named links start with: every page says it too. */
const HANDLE = ["links", "handle"];

type Asked = { query?: string; profileId?: string };

function useLinks(queryKey: QueryKey, { query, profileId }: Asked, options?: { keepsShown: boolean }) {
  const client = useQueryClient();
  const list = useInfiniteList<ResumeLink>(
    queryKey,
    async (cursor, signal) => {
      const { blocked, handleName, ...page } = await ResumeLinksService.resumeLinksControllerFindPage(
        undefined,
        cursor,
        query || undefined,
        profileId,
        signal,
      );
      client.setQueryData(BLOCKED, blocked);
      client.setQueryData(HANDLE, handleName ?? null);
      return page;
    },
    options,
  );
  const { data: blocked = false } = useQuery<boolean>({ queryKey: BLOCKED, queryFn: skipToken });
  const { data: handleName = null } = useQuery<string | null>({ queryKey: HANDLE, queryFn: skipToken });
  return { ...list, blocked, handleName };
}

/** The links the user answers for, in a company those of all managers, found by the words of `query`. */
export const useFoundLinks = (query: string) => useLinks([...FOUND, query], { query }, { keepsShown: true });

/** The links of one profile. */
export const useLinksOf = (profileId: string) => useLinks([...OF_PROFILES, profileId], { profileId });

/** Shows a change of a link the user made wherever links are shown. */
export function useLinkChanges() {
  const client = useQueryClient();
  return useMemo(() => {
    const change = (changeItems: (items: ResumeLink[]) => ResumeLink[]) => {
      for (const prefix of [FOUND, OF_PROFILES]) changeLists(client, prefix, changeItems);
    };
    return {
      added: (link: ResumeLink) => {
        putQueryData<InfiniteData<Page<ResumeLink>>>(client, [...OF_PROFILES, link.profileDataId], (known) => {
          const [first, ...rest] = known?.pages ?? [];
          return known && first && { ...known, pages: [{ ...first, items: [link, ...first.items] }, ...rest] };
        });
        // Whether a search finds it is known on the server
        void client.invalidateQueries({ queryKey: FOUND });
      },
      changed: (link: ResumeLink) => change((items) => items.map((item) => (item.id === link.id ? link : item))),
      removed: (id: string) => change((items) => items.filter((item) => item.id !== id)),
      /** Links were made or closed on the server, so what is shown is asked for again. */
      reload: () => void client.invalidateQueries({ queryKey: ["links"] }),
      /** The cards of the profile in loaded lists say whether it has links. */
      mark: (profileId: string, isShared: boolean) => markProfile(client, profileId, { isShared }),
    };
  }, [client]);
}
