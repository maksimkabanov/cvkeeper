import { useEffect, useState } from "react";
import { ResumeUploadsService } from "@repo/api-client";

/** How many uploaded files wait for a decision; 0 until it is known. */
export function useWaitingUploads(): number {
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    let left = false;
    ResumeUploadsService.uploadsControllerList().then(
      ({ items }) => !left && setWaiting(items.filter(({ status }) => status === "DONE").length),
      // The page of the uploads itself tells what is wrong
      () => undefined,
    );
    return () => {
      left = true;
    };
  }, []);
  return waiting;
}
