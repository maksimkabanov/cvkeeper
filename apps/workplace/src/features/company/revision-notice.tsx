import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Button } from "@mantine/core";
import { RevisionsService } from "@repo/api-client";
import { useProfileT } from "../profile-data/i18n";

export const reviewPath = (profileId: string) => `/profiles/${encodeURIComponent(profileId)}/review`;

/** Tells a manager who edits a profile that its employee proposes changes. Without an answer it says nothing. */
export function RevisionNotice({ profileId }: { profileId: string }) {
  const { tr } = useProfileT();
  const [waits, setWaits] = useState(false);
  useEffect(() => {
    let cancelled = false;
    RevisionsService.revisionsControllerFind(profileId).then(
      ({ revision }) => !cancelled && setWaits(revision !== null),
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [profileId]);
  if (!waits) return null;
  return (
    <Alert color="blue" title={tr("company.revision.waits")}>
      <Button component={Link} to={reviewPath(profileId)} size="xs" variant="light">
        {tr("company.revision.review")}
      </Button>
    </Alert>
  );
}
