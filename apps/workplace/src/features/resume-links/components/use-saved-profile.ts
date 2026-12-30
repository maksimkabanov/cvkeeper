import { useCallback, useEffect, useState } from "react";
import { ProfileDataService } from "@repo/api-client";
import type { JsonResume } from "../../profile-data/model/types";
import type { PrintChoice } from "../../resumes/model/print-choice";
import { lookOfProfile } from "../../resumes/model/profile-look";

/** Readers see the profile as it was saved, whatever is on the screen of the editor. */
export function useSavedProfile(id: string) {
  const [saved, setSaved] = useState<{ content: JsonResume; look: PrintChoice | undefined }>();
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    let current = true;
    setFailed(false);
    ProfileDataService.profileDataControllerFindOne(id).then(
      (record) => current && setSaved({ content: record.content, look: lookOfProfile(record) }),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [id]);
  useEffect(load, [load]);
  return { ...saved, failed, retry: () => void load() };
}
