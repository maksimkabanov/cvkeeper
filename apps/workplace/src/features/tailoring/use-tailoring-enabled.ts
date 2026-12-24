import { useEffect, useState } from "react";
import { TailoringService } from "@repo/api-client";

/** Asked once for the whole app; a request without an answer is asked again. */
let asked: Promise<boolean> | undefined;

function ask(profileId: string): Promise<boolean> {
  asked ??= TailoringService.tailoringControllerStatus(profileId).then(
    ({ enabled }) => enabled,
    () => {
      asked = undefined;
      return false;
    },
  );
  return asked;
}

/** Whether to offer tailoring; the api switches it off for everybody at once. Any profile will do to ask. */
export function useTailoringEnabled(profileId: string | undefined): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    void ask(profileId).then((answer) => !cancelled && setEnabled(answer));
    return () => {
      cancelled = true;
    };
  }, [profileId]);
  return enabled;
}
