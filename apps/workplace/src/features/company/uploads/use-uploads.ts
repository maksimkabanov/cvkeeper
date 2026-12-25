import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ResumeUploadsService } from "@repo/api-client";
import { isActive, useWaitNotice } from "../../waiting/use-wait-notice";
import type { UploadList } from "./decisions";
import { createSender, type Outgoing } from "./sender";

const POLL_MS = 2_000;

/** The same objects for what did not change, so that only the rows that did are drawn again. */
function keepSame(before: UploadList | undefined, now: UploadList): UploadList {
  const known = new Map(before?.items.map((item) => [item.id, item]));
  return {
    ...now,
    items: now.items.map((item) => {
      const last = known.get(item.id);
      return last && JSON.stringify(last) === JSON.stringify(item) ? last : item;
    }),
  };
}

/** The resume files of the company that wait for a decision, and those on their way from this browser. */
export function useUploads() {
  const [list, setList] = useState<UploadList>();
  const [failed, setFailed] = useState(false);
  const [outgoing, setOutgoing] = useState<Outgoing[]>([]);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const loaded = await ResumeUploadsService.uploadsControllerList();
      // An older answer may still name what was decided meanwhile
      if (request === latest.current) {
        setList((before) => keepSame(before, loaded));
        setFailed(false);
      }
      return loaded;
    } catch {
      if (request === latest.current) setFailed(true);
      return undefined;
    }
  }, []);

  const [sender] = useState(() =>
    createSender({
      send: (file) => ResumeUploadsService.uploadsControllerAdd({ file }),
      onChange: setOutgoing,
      onAnswer: () => void reload(),
    }),
  );
  useEffect(() => sender.start(), [sender]);
  useEffect(() => void reload(), [reload]);

  const waiting = list?.items.filter(isActive);
  const reading = Boolean(waiting?.length);
  useEffect(() => {
    if (!reading) return;
    const timer = setInterval(() => void reload(), POLL_MS);
    return () => clearInterval(timer);
  }, [reading, reload]);

  // More files make a new wait, which may be longer than what was told of the last one
  const newest = waiting?.slice(-1)[0]?.id;
  const secondsLeft = list?.secondsLeft;
  const notice = useWaitNotice(
    // A new object with every answer: the notice counts the time from them
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useMemo(() => (newest ? { id: newest, status: "QUEUED", secondsLeft } : undefined), [newest, secondsLeft, list]),
  );

  /** Takes out a file that is decided on. */
  const forget = useCallback((id: string) => {
    latest.current++;
    setList((now) => now && { ...now, items: now.items.filter((item) => item.id !== id) });
  }, []);

  return { list, failed, reload, forget, outgoing, sender, notice };
}
