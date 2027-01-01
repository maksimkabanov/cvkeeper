import type { ReactNode } from "react";
import { Alert, List, Stack, Text, Title } from "@mantine/core";
import { SECTION_IDS } from "../../profile-data/components/sections";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import {
  editsBySection,
  isOutdated,
  projectOf,
  type Decision,
  type Decisions,
  type Drafts,
  type Tailoring,
} from "../model/edits";
import type { Answer, Answers } from "../model/answers";
import { EditCard } from "./edit-card";
import { MissingRequirements } from "./missing-requirements";

type Props = {
  profileId: string;
  content: JsonResume;
  tailoring: Tailoring;
  /** The profile was saved since the edits were made. */
  changed: boolean;
  decisions: Decisions;
  onDecide: (index: number, decision?: Decision) => void;
  drafts: Drafts;
  onDraft: (index: number, draft?: string) => void;
  answers: Answers;
  onAnswer: (requirementId: string, answer?: Answer) => void;
  /** See `MissingRequirements`. */
  keepsAnswers?: boolean;
  /** What the model made of the answers. */
  worded: Answers;
  wordAction: ReactNode;
  disabled: boolean;
  /** Asks for edits for another vacancy. */
  action: ReactNode;
};

/** The last step: what the vacancy asks for and the edits to decide on. */
export function Suggestions(props: Props) {
  const { profileId, content, tailoring, changed, decisions, onDecide, drafts, onDraft, answers, onAnswer, keepsAnswers, disabled, action } =
    props;
  const { worded, wordAction } = props;
  const { tr } = useProfileT();
  const { vacancy, edits, notes } = tailoring;
  const withStatus = (status: string) => vacancy.requirements.filter((item) => item.status === status);
  const missing = withStatus("MISSING");
  const nothingFits = missing.length > 0 && missing.length === vacancy.requirements.length;
  const textOf = new Map(vacancy.requirements.map(({ id, text }) => [id, text]));

  return (
    <Stack gap="lg">
      <div>
        <Title order={2} size="h3" className="[overflow-wrap:anywhere]">
          {projectOf(vacancy) || tr("tailor.vacancy")}
        </Title>
        <Text size="sm" c="dimmed" mt={4}>
          {tr("tailor.requirements", {
            shown: withStatus("SHOWN").length,
            hidden: withStatus("HIDDEN").length,
            missing: missing.length,
          })}
        </Text>
        <div className="mt-2">{action}</div>
      </div>
      {changed && <Alert color="orange">{tr("tailor.changed")}</Alert>}
      {notes.length > 0 && (
        <Alert color="gray" title={tr("tailor.notes")}>
          <List size="sm" listStyleType="disc">
            {notes.map((note, index) => (
              <List.Item key={index}>{note}</List.Item>
            ))}
          </List>
        </Alert>
      )}
      {edits.length === 0 && <Alert color="gray">{tr(nothingFits ? "tailor.nothingFound" : "tailor.nothing")}</Alert>}
      {editsBySection(edits, SECTION_IDS).map(({ section, items }) => (
        <section key={section}>
          <Title order={3} size="h5" mb="xs">
            {tr(`profileEditor.sections.${section}.title`)}
          </Title>
          <Stack gap="sm">
            {items.map(({ edit, index }) => (
              <EditCard
                key={index}
                edit={edit}
                content={content}
                requirements={edit.requirementIds.flatMap((id) => textOf.get(id) ?? [])}
                outdated={isOutdated(content, edit, changed)}
                decision={decisions[index]}
                disabled={disabled}
                onDecide={(decision) => onDecide(index, decision)}
                draft={drafts[index]}
                onDraft={(draft) => onDraft(index, draft)}
              />
            ))}
          </Stack>
        </section>
      ))}
      {missing.length > 0 && (
        <MissingRequirements
          profileId={profileId}
          content={content}
          requirements={missing}
          changed={changed}
          answers={answers}
          worded={worded}
          action={wordAction}
          onAnswer={onAnswer}
          keepsAnswers={keepsAnswers}
          disabled={disabled}
        />
      )}
    </Stack>
  );
}
