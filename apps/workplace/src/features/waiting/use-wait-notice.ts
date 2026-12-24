import { useEffect, useState } from "react";
import { nextNotice, type WaitNotice } from "@repo/api-client/wait-notice";

type Job = { id: string; status: string; secondsLeft?: number };

/** The job still waits or runs: ask for the status again. */
export const isActive = (job: Pick<Job, "status"> | undefined) =>
  job?.status === "QUEUED" || job?.status === "RUNNING";

/**
 * What to tell about a job that waits for its turn (`nextNotice`). Being done
 * takes a while too, but that is no reason to call the service busy.
 */
export function useWaitNotice(job: Job | undefined): WaitNotice {
  const [wait, setWait] = useState<{ id: string; since: number; notice: WaitNotice }>();
  useEffect(() => {
    setWait((last) => {
      if (!job || !isActive(job)) return undefined;
      const { id, since, notice } =
        last?.id === job.id ? last : { id: job.id, since: Date.now(), notice: undefined };
      if (job.status !== "QUEUED" && notice === undefined) return { id, since, notice };
      const waited = (Date.now() - since) / 1000;
      return { id, since, notice: nextNotice(notice, { waited, left: job.secondsLeft ?? 0 }) };
    });
  }, [job]);
  return wait?.notice;
}
