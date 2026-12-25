import { Alert, Anchor, Button, Group, Loader, Paper, Stack, Text } from "@mantine/core";
import { Sparkles } from "lucide-react";
import type { WaitNotice } from "@repo/api-client/wait-notice";
import { useProfileT } from "../../profile-data/i18n";
import { isActive } from "../../waiting/use-wait-notice";
import type { Wording } from "../model/wording";

type Props = {
  wording?: Wording;
  /** How many answers would be sent. */
  count: number;
  /** An answer is being typed: it would miss the only request. */
  typing: boolean;
  notice: WaitNotice;
  problem?: string;
  sending: boolean;
  disabled: boolean;
  onWord: () => void;
};

/** Asks the model to word the answers of the person, once for each vacancy. */
export function WordAnswers({ wording, count, typing, notice, problem, sending, disabled, onWord }: Props) {
  const { tr, locale } = useProfileT();

  if (isActive(wording)) {
    return (
      <Group gap="sm" role="status" wrap="nowrap">
        <Loader size="sm" />
        <Text size="sm">
          {tr(notice === undefined ? "tailor.wording" : "tailor.wordingBusy")}
          {notice !== undefined &&
            ` ${notice === 0 ? tr("resumeEditor.pdfUnderMinute") : tr("resumeEditor.pdfMinutes", { minutes: notice })}`}
        </Text>
      </Group>
    );
  }
  if (wording?.status === "DONE") {
    return (
      <Text size="sm" c="dimmed" role="status">
        {tr(wording.texts.length > 0 ? "tailor.worded" : "tailor.wordedNone")}
      </Text>
    );
  }
  if (count === 0) return null;
  const failure = problem ?? (wording?.status === "FAILED" ? tr("tailor.wordingFailed") : undefined);
  return (
    <Paper withBorder radius="lg" p="sm">
      <Stack gap="sm">
        <Text size="sm">{tr("tailor.wordAsk")}</Text>
        <Text size="xs" c="dimmed">
          {tr("tailor.wordPrivacy")}{" "}
          <Anchor href={`/${locale}/privacy`} target="_blank" size="xs" underline="always">
            {tr("profiles.pdf.privacyLink")}
          </Anchor>
        </Text>
        {failure && <Alert color="yellow">{failure}</Alert>}
        <Group gap="sm">
          <Button
            size="sm"
            className="pointer-coarse:h-10"
            variant="default"
            leftSection={<Sparkles size={15} />}
            loading={sending}
            disabled={disabled || typing}
            onClick={onWord}
          >
            {tr("tailor.word")}
          </Button>
          {typing && (
            <Text size="xs" c="dimmed">
              {tr("tailor.finishFirst")}
            </Text>
          )}
        </Group>
      </Stack>
    </Paper>
  );
}
