import { useState } from "react";
import { Button, Group, Stack, Text } from "@mantine/core";
import { useProfileT } from "../../profile-data/i18n";
import { Modal } from "../../windows/windows";
import type { PrintAllowance } from "../api";
import { allowanceText } from "../model/allowance";

export type Question = {
  allowance: PrintAllowance;
  answer: (agreed: boolean) => void;
};

/** Above the dialog that prints. */
const Z_INDEX = 300;

/** Asks before one of the last PDFs is spent; each `question` is answered once. */
export function SpendWindow({ question }: { question: Question | undefined }) {
  const { tr, locale } = useProfileT();
  const [answered, setAnswered] = useState<Question>();
  const told = question && allowanceText(question.allowance, locale);

  const answer = (agreed: boolean) => {
    setAnswered(question);
    question?.answer(agreed);
  };

  return (
    <Modal
      opened={question !== undefined && question !== answered}
      onClose={() => answer(false)}
      title={tr("resumeEditor.spendTitle")}
      zIndex={Z_INDEX}
      closeButtonProps={{ "aria-label": tr("resumeEditor.spendCancel") }}
    >
      <Stack gap="md">
        {told && <Text size="sm">{tr(told.key, told.values)}</Text>}
        <Text size="sm">{tr("resumeEditor.spendText")}</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => answer(false)}>
            {tr("resumeEditor.spendCancel")}
          </Button>
          <Button onClick={() => answer(true)} data-autofocus>
            {tr("resumeEditor.downloadPdf")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
