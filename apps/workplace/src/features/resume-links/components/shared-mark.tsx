import { ActionIcon, Tooltip } from "@mantine/core";
import { Link2 } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import { useResumeLinks, type ShareRequest } from "../links-context";

/** The sign of a profile that has links; opens them. */
export function SharedMark(request: ShareRequest) {
  const { tr } = useProfileT();
  const { share } = useResumeLinks();
  return (
    <Tooltip label={tr("share.mark")}>
      <ActionIcon
        variant="light"
        size="lg"
        aria-label={tr("share.mark")}
        onClick={() => share(request)}
        className="shrink-0"
      >
        <Link2 size={16} />
      </ActionIcon>
    </Tooltip>
  );
}
