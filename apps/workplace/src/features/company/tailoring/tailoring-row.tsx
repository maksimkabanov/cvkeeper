import { Button, Loader, Text } from "@mantine/core";
import type { TailoringService } from "@repo/api-client";
import { Link } from "react-router-dom";
import { ProfileHeading } from "../../profile-data/components/profile-heading";
import { useProfileT } from "../../profile-data/i18n";
import { profileHeading } from "../../profile-data/model/names";
import { jobProblemOf } from "../../tailoring/model/tailoring-problem";
import { useProblemText } from "../../tailoring/use-problem-text";
import { isActive } from "../../waiting/use-wait-notice";

export type Tailorings = Awaited<ReturnType<typeof TailoringService.companyTailoringsControllerRecent>>;

/** As every list of a company names the profile. */
export const nameOf = (profile: Tailorings["items"][number]["profile"]) =>
  profileHeading({ ...profile, label: "" }, "COMPANY").main;

/** How the edits of one profile go, and the way to them. */
export function TailoringRow({ item }: { item: Tailorings["items"][number] }) {
  const { tr } = useProfileT();
  const problemText = useProblemText();
  const { profile, status, vacancy, edits = 0 } = item;
  const text =
    status === "FAILED"
      ? problemText(jobProblemOf(item))
      : status === "DONE"
        ? [vacancy, tr("company.tailoring.edits", { count: edits })].filter(Boolean).join(" · ")
        : tr("company.tailoring.reading");
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <ProfileHeading profile={{ ...profile, label: "" }} size="sm" />
        <Text size="sm" className="wrap-anywhere">
          {text}
        </Text>
      </div>
      {isActive(item) && <Loader size="sm" className="shrink-0" />}
      {status === "DONE" && (
        <Button
          component={Link}
          to={`/profiles/${profile.id}/tailor`}
          variant="default"
          size="sm"
          className="shrink-0"
          aria-label={tr("company.tailoring.openFor", { name: nameOf(profile) })}
        >
          {tr("company.tailoring.open")}
        </Button>
      )}
    </li>
  );
}
