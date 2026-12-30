import { useQuery } from "@tanstack/react-query";
import { ProfileDataService } from "@repo/api-client";
import type { JsonResume } from "../../profile-data/model/types";
import { lookOfProfile } from "../../resumes/model/profile-look";

/** Readers see the profile as it was saved, whatever is on the screen of the editor. */
export function useSavedProfile(id: string) {
  const { data, isError, refetch } = useQuery({
    queryKey: ["links", "saved-profile", id],
    queryFn: async () => {
      const record = await ProfileDataService.profileDataControllerFindOne(id);
      return { content: record.content as JsonResume, look: lookOfProfile(record) };
    },
    // As it is saved now: it may have been edited since the last look
    gcTime: 0,
  });
  return { ...data, failed: isError, retry: () => void refetch() };
}
