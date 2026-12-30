import { ActionIcon, Tooltip } from "@mantine/core";
import { Link2, Share2 } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import { useResumeLinks, type ShareRequest } from "../links-context";
import { useLinksOf } from "../links-queries";

/** Opens the links of a profile, and shows whether it has any. */
export function ShareButton({ disabled, ...request }: ShareRequest & { disabled?: boolean }) {
  const { tr } = useProfileT();
  const { share } = useResumeLinks();
  const shared = (useLinksOf(request.profileId).items ?? []).length > 0;
  const label = tr(shared ? "share.mark" : "share.action");
  return (
    <Tooltip label={label}>
      <ActionIcon
        variant={shared ? "light" : "default"}
        size="lg"
        aria-label={label}
        disabled={disabled}
        onClick={() => share(request)}
        className="shrink-0 pointer-coarse:size-10"
      >
        {shared ? <Link2 size={16} /> : <Share2 size={16} />}
      </ActionIcon>
    </Tooltip>
  );
}
