import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Alert, Anchor, List, Stack, Text, Title } from "@mantine/core";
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
import { EditCard } from "./edit-card";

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
  disabled: boolean;
  /** Asks for edits for another vacancy. */
  action: ReactNode;
};

/** The last step: what the vacancy asks for and the edits to decide on. */
export function Suggestions(props: Props) {
  const { profileId, content, tailoring, changed, decisions, onDecide, drafts, onDraft, disabled, action } = props;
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
      {changed && <Alert color="yellow">{tr("tailor.changed")}</Alert>}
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
        <section>
          <Title order={3} size="h5" mb="xs">
            {tr("tailor.missing")}
          </Title>
          <List size="sm" listStyleType="disc">
            {missing.map(({ id, text }) => (
              <List.Item key={id}>{text}</List.Item>
            ))}
          </List>
          <Text size="sm" c="dimmed" mt="xs">
            {tr("tailor.missingHint")}{" "}
            <Anchor component={Link} to={`/profiles/${profileId}`} size="sm" underline="always">
              {tr("tailor.openEditor")}
            </Anchor>
          </Text>
        </section>
      )}
    </Stack>
  );
}
