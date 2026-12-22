import { Badge, Text } from "@mantine/core";
import { useProfileT } from "../../profile-data/i18n";
import type { PrintAllowance } from "../api";
import { allowanceLevel, needsPreviewHint } from "../model/allowance";

/**
 * How many PDFs are left, next to the button that downloads one, once there
 * are few; only the numbers on phones and tablets.
 */
export function PdfAllowance({ allowance }: { allowance: PrintAllowance | undefined }) {
  const { tr, locale } = useProfileT();
  const level = allowance && allowanceLevel(allowance);
  if (!level) return null;

  const { limit, remaining, renewsAt, availableAt } = allowance;
  const dateText = (date: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(date));
  const text =
    level === "none" && availableAt
      ? tr("resumeEditor.pdfNoneLeft", { date: dateText(availableAt) })
      : level === "last" && renewsAt
        ? tr("resumeEditor.pdfLastLeft", { remaining, limit, date: dateText(renewsAt) })
        : tr("resumeEditor.pdfLeft", { remaining, limit });
  const look = {
    color: level === "low" ? "gray" : "orange",
    variant: "light",
    size: "lg",
    tt: "none",
    className: "shrink-0",
  } as const;

  return (
    <>
      <Badge {...look} visibleFrom="md">
        {text}
      </Badge>
      <Badge {...look} hiddenFrom="md" role="img" aria-label={text}>
        {remaining}/{limit}
      </Badge>
    </>
  );
}

/** Over the preview until the user has a few PDFs: it is free to look at. */
export function PreviewHint({ allowance }: { allowance: PrintAllowance | undefined }) {
  const { tr } = useProfileT();
  if (!allowance || !needsPreviewHint(allowance)) return null;
  return (
    <Text size="sm" c="dimmed" mb="xs">
      {tr("resumeEditor.previewHint")}
    </Text>
  );
}
