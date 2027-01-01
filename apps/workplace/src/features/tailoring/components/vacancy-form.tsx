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
  /** What raises that limit, beside it. */
  raise?: ReactNode;
  sending: boolean;
  onSend: () => void;
  /** Goes back to the edits that are there. */
  onCancel?: () => void;
  /**
   * Whose resumes the vacancy is for, when there are many: the field to choose them, how many are
   * chosen, and how many more may be read today.
   */
  many?: { field: ReactNode; count: number; attempts: number };
  /** The vacancy is the one sent last, which the user has not touched: empties the form for another one. */
  onClear?: () => void;
  /** What is asked for. */
  texts?: "tailor" | "letter" | "pick";
  /** What the new edits replace; without it, those of the one profile. */
  replaces?: string;
  /** Paid for already: no limit is asked. */
  covered?: string;
};

/** The first step: the text of the vacancy and what the user wants besides. */
export function VacancyForm(props: Props) {
  const { value, onChange, status, failure, problem, refusal, raise, sending, onSend, onCancel, onClear, many, covered } = props;
  const { texts = "tailor" } = props;
  const { tr, locale } = useProfileT();
  const uses = many?.count ?? 1;
  const room = Math.min(status.remaining, many?.attempts ?? Infinity);
  const tooMany = many !== undefined && !refusal && uses > room;
  const ready = value.vacancy.trim() !== "" && uses > 0 && !tooMany && !refusal && status.enabled;
  const replaces = props.replaces ?? (onCancel && !many && texts === "tailor" ? tr("tailor.replaces") : undefined);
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
        {failure && <Alert color="orange">{failure}</Alert>}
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
        {onClear && (
          <Group gap="sm">
            <Text size="sm">{tr("letter.lastVacancy")}</Text>
            <Button size="xs" variant="default" onClick={onClear} disabled={sending} className="pointer-coarse:h-10">
              {tr("letter.clearVacancy")}
            </Button>
          </Group>
        )}
        <Textarea
          label={tr(`${texts}.wishes`)}
          description={tr(`${texts}.wishesHint`)}
          placeholder={tr(`${texts}.wishesExample`)}
          autosize
          minRows={2}
          maxRows={8}
          maxLength={wishesSchema.maxLength}
          value={value.wishes}
          readOnly={sending}
          onChange={(event) => onChange({ ...value, wishes: event.currentTarget.value })}
        />
        <Text size="sm" c="dimmed">
          {tr(`${texts}.privacy`)}{" "}
          <Anchor href={`/${locale}/privacy`} target="_blank" size="sm" underline="always">
            {tr("profiles.pdf.privacyLink")}
          </Anchor>
        </Text>
        {problem && problem !== refusal && <Alert color="orange">{problem}</Alert>}
        {refusal && (
          <Alert color="orange">
            <Group justify="space-between" gap="sm">
              {refusal}
              {raise}
            </Group>
          </Alert>
        )}
        {tooMany && (
          <Alert color="orange" role="status">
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
            {covered ?? (
              <>
                {tr("tailor.remaining", { remaining: status.remaining, limit: status.limit })}{" "}
                {status.renewsAt
                  ? tr("tailor.renewsAt", { date: dateText(status.renewsAt) })
                  : tr("tailor.renews", { days: status.days })}
              </>
            )}
          </Text>
          <Group gap="sm">
            {onCancel && (
              <Button variant="default" onClick={onCancel} disabled={sending}>
                {tr(texts === "tailor" ? "tailor.backToEdits" : `${texts}.back`)}
              </Button>
            )}
            <Button type="submit" leftSection={<Sparkles size={16} />} loading={sending} disabled={!ready}>
              {tr(`${texts}.start`)}
            </Button>
          </Group>
        </Group>
      </Stack>
    </form>
  );
}
