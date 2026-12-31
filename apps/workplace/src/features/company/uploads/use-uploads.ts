import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ResumeUploadsService } from "@repo/api-client";
import { fetchAnew, putQueryData } from "../../queries/query-changes";
import { isActive, useWaitNotice } from "../../waiting/use-wait-notice";
import type { UploadList } from "./decisions";
import { createSender, type Outgoing } from "./sender";
import { uploadsQuery } from "./uploads-query";

const POLL_MS = 2_000;

/** The resume files of the company that wait for a decision, and those on their way from this browser. */
export function useUploads() {
  const client = useQueryClient();
  // What did not change stays the same object, so that only the rows that did are drawn again
  const { data: list, isError: failed, dataUpdatedAt } = useQuery({
    ...uploadsQuery,
    refetchInterval: ({ state }) => state.data?.items.some(isActive) ? POLL_MS : false,
    refetchOnWindowFocus: ({ state }) => state.data?.items.some(isActive) ? "always" : false,
  });
  const [outgoing, setOutgoing] = useState<Outgoing[]>([]);
  const [sent, setSent] = useState(0);
  /** The files as they are now; undefined without an answer. */
  const reload = useCallback(() => fetchAnew(client, uploadsQuery).catch(() => undefined), [client]);

  const [sender] = useState(() =>
    createSender({
      send: (file) => ResumeUploadsService.uploadsControllerAdd({ file }),
      onChange: (files, count) => {
        setOutgoing(files);
        setSent(count);
      },
      onAnswer: () => void reload(),
    }),
  );
  useEffect(() => sender.start(), [sender]);

  const waiting = list?.items.filter(isActive);

  // More files make a new wait, which may be longer than what was told of the last one
  const newest = waiting?.slice(-1)[0]?.id;
  const secondsLeft = list?.secondsLeft;
  const notice = useWaitNotice(
    // Also with every answer that says the same: the notice counts the time from them
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useMemo(() => (newest ? { id: newest, status: "QUEUED", secondsLeft } : undefined), [newest, secondsLeft, dataUpdatedAt]),
  );

  /** Takes out a file that is decided on. */
  const forget = useCallback(
    (id: string) =>
      putQueryData<UploadList>(client, uploadsQuery.queryKey, (now) =>
        now && { ...now, items: now.items.filter((item) => item.id !== id) },
      ),
    [client],
  );

  return { list, failed, reload, forget, outgoing, sent, sender, notice };
}
