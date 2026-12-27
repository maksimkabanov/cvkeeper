import { Badge, Text, Tooltip } from "@mantine/core";
import { useProfileT } from "../../profile-data/i18n";
import type { PrintAllowance } from "../api";
import { allowanceLevel, allowanceText, needsPreviewHint } from "../model/allowance";

/**
 * How many PDFs are left, next to the button that downloads one, once there
 * are few; only the numbers on phones and tablets.
 */
export function PdfAllowance({ allowance }: { allowance: PrintAllowance | undefined }) {
  const { tr, locale } = useProfileT();
  const level = allowance && allowanceLevel(allowance);
  const told = allowance && allowanceText(allowance, locale);
  if (!level || !told) return null;

  const { limit, remaining } = allowance;
  const text = tr(told.key, told.values);
  const look = {
    color: level === "low" ? "gray" : "orange",
    variant: "light",
    size: "lg",
    tt: "none",
    className: "shrink-0",
  } as const;

  return (
    <>
      <Tooltip label={tr("resumeEditor.pdfAgainFree")} events={{ hover: true, focus: false, touch: true }}>
        <Badge {...look} visibleFrom="md">
          {text}
        </Badge>
      </Tooltip>
      <Tooltip label={tr("resumeEditor.pdfAgainFree")} events={{ hover: true, focus: false, touch: true }}>
        <Badge {...look} hiddenFrom="md" role="img" aria-label={text}>
          {remaining}/{limit}
        </Badge>
      </Tooltip>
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
