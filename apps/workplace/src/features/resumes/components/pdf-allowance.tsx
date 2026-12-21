import { Text } from "@mantine/core";
import { useProfileT } from "../../profile-data/i18n";
import type { PrintAllowance } from "../api";

/** How many PDFs are left, next to the button that downloads one; only the numbers on phones. */
export function PdfAllowance({ allowance }: { allowance: PrintAllowance | undefined }) {
  const { tr, locale } = useProfileT();
  if (!allowance) return null;

  const { limit, remaining, availableAt } = allowance;
  const text = availableAt
    ? tr("resumeEditor.pdfNoneLeft", {
        date: new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
          new Date(availableAt),
        ),
      })
    : tr("resumeEditor.pdfLeft", { remaining, limit });

  return (
    <>
      <Text size="xs" c="dimmed" visibleFrom="sm">
        {text}
      </Text>
      <Text size="xs" c="dimmed" hiddenFrom="sm" role="img" aria-label={text}>
        {remaining}/{limit}
      </Text>
    </>
  );
}
