import { Alert, Anchor, Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { useProfileT } from "../../profile-data/i18n";
import { vacancySchema, wishesSchema } from "../model/limits";
import type { TailoringAllowance } from "../model/tailoring-problem";

export type Asked = { vacancy: string; wishes: string };

type Props = {
  value: Asked;
  onChange: (value: Asked) => void;
  status: TailoringAllowance;
  /** Why the last vacancy gave no edits. */
  failure?: string;
  /** Why this one could not be sent. */
  problem?: string;
  /** The limit that would refuse this one. */
  refusal?: string;
  sending: boolean;
  onSend: () => void;
  /** Goes back to the edits that are there. */
  onCancel?: () => void;
  /**
   * Whose resumes the vacancy is for, when there are many: the field to choose them, how many are
   * chosen, and how many more may be read today.
   */
  many?: { field: ReactNode; count: number; attempts: number };
  /** What the new edits replace; without it, those of the one profile. */
  replaces?: string;
};

/** The first step: the text of the vacancy and what the user wants besides. */
export function VacancyForm(props: Props) {
  const { value, onChange, status, failure, problem, refusal, sending, onSend, onCancel, many } = props;
  const { tr, locale } = useProfileT();
  const uses = many?.count ?? 1;
  const room = Math.min(status.remaining, many?.attempts ?? Infinity);
  const tooMany = many !== undefined && !refusal && uses > room;
  const ready = value.vacancy.trim() !== "" && uses > 0 && !tooMany && !refusal && status.enabled;
  const replaces = props.replaces ?? (onCancel && !many ? tr("tailor.replaces") : undefined);
  const dateText = (date: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(new Date(date));

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (ready && !sending) onSend();
      }}
    >
      <Stack gap="md">
        {/* The page is at its top after the wait, and the button is below the screen of a phone */}
        {failure && <Alert color="yellow">{failure}</Alert>}
        {many?.field}
        <Textarea
          label={tr("tailor.vacancy")}
          description={tr("tailor.vacancyHint")}
          required
          autosize
          minRows={8}
          maxRows={20}
          maxLength={vacancySchema.maxLength}
          value={value.vacancy}
          readOnly={sending}
          onChange={(event) => onChange({ ...value, vacancy: event.currentTarget.value })}
        />
        <Textarea
          label={tr("tailor.wishes")}
          description={tr("tailor.wishesHint")}
          placeholder={tr("tailor.wishesExample")}
          autosize
          minRows={2}
          maxRows={8}
          maxLength={wishesSchema.maxLength}
          value={value.wishes}
          readOnly={sending}
          onChange={(event) => onChange({ ...value, wishes: event.currentTarget.value })}
        />
        <Text size="sm" c="dimmed">
          {tr("tailor.privacy")}{" "}
          <Anchor href={`/${locale}/privacy`} target="_blank" size="sm" underline="always">
            {tr("profiles.pdf.privacyLink")}
          </Anchor>
        </Text>
        {problem && <Alert color="yellow">{problem}</Alert>}
        {refusal && refusal !== problem && <Alert color="yellow">{refusal}</Alert>}
        {tooMany && (
          <Alert color="yellow" role="status">
            {tr(room < status.remaining ? "company.tailoring.tooManyToday" : "company.tailoring.tooMany", {
              count: uses,
              remaining: room,
            })}
          </Alert>
        )}
        {replaces && <Alert color="gray">{replaces}</Alert>}
        <Group justify="space-between" gap="sm">
          <Text size="sm">
            {many && `${tr("company.search.chosen", { count: uses })}. `}
            {tr("tailor.remaining", { remaining: status.remaining, limit: status.limit })}{" "}
            {status.renewsAt
              ? tr("tailor.renewsAt", { date: dateText(status.renewsAt) })
              : tr("tailor.renews", { days: status.days })}
          </Text>
          <Group gap="sm">
            {onCancel && (
              <Button variant="default" onClick={onCancel} disabled={sending}>
                {tr("tailor.backToEdits")}
              </Button>
            )}
            <Button type="submit" leftSection={<Sparkles size={16} />} loading={sending} disabled={!ready}>
              {tr("tailor.start")}
            </Button>
          </Group>
        </Group>
      </Stack>
    </form>
  );
}
