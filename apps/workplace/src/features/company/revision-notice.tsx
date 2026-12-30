import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { Alert, Button } from "@mantine/core";
import { RevisionsService } from "@repo/api-client";
import { useProfileT } from "../profile-data/i18n";

export const reviewPath = (profileId: string) => `/profiles/${encodeURIComponent(profileId)}/review`;

/** Tells a manager who edits a profile that its employee proposes changes. Without an answer it says nothing. */
export function RevisionNotice({ profileId }: { profileId: string }) {
  const { tr } = useProfileT();
  const { data: waits } = useQuery({
    queryKey: ["revision", "waits", profileId],
    queryFn: async () => (await RevisionsService.revisionsControllerFind(profileId)).revision !== null,
  });
  if (!waits) return null;
  return (
    <Alert color="blue" title={tr("company.revision.waits")}>
      <Button component={Link} to={reviewPath(profileId)} size="xs" variant="light">
        {tr("company.revision.review")}
      </Button>
    </Alert>
  );
}
