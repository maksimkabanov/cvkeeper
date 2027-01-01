import type { ReactNode } from "react";
import { Link } from "react-router";
import { Anchor, Button, Card, Group, NativeSelect, Stack, Text, Textarea, Title } from "@mantine/core";
import { Plus } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import { commonAnswer, isComplete, placeOf, placesOf, type Answer, type Answers, type Place } from "../model/answers";
import type { Requirement } from "../model/edits";
import { isOffered } from "../model/wording";

/** Tapped many times in a row on a phone. */
const TOUCH = "pointer-coarse:h-10";

type Props = {
  profileId: string;
  content: JsonResume;
  requirements: Requirement[];
  /** The profile was saved since: a group of skills may be another one by now. */
  changed: boolean;
  answers: Answers;
  /** What the model made of the answers, to take or to leave. */
  worded: Answers;
  /** Without an answer the requirement is only listed again. */
  onAnswer: (id: string, answer?: Answer) => void;
  /** What is added to a job or a project goes into the history of the person too. */
  keepsAnswers?: boolean;
  disabled: boolean;
  /** Asks the model to word the answers. */
  action: ReactNode;
};

/** What the vacancy asks for and the profile does not say: the person may know better. */
export function MissingRequirements(props: Props) {
  const { profileId, content, requirements, changed, answers, worded, onAnswer, keepsAnswers, disabled, action } = props;
  const { tr } = useProfileT();
  const places = placesOf(content);

  return (
    <section>
      <Title order={3} size="h5">
        {tr("tailor.missing")}
      </Title>
      <Text size="sm" c="dimmed" mt={4} mb="xs">
        {tr(places.length > 0 ? "tailor.missingAsk" : "tailor.missingHint")} {places.length > 0 && keepsAnswers && `${tr("tailor.missingKept")} `}
        <Anchor component={Link} to={`/profiles/${profileId}`} size="sm" underline="always">
          {tr("tailor.openEditor")}
        </Anchor>
      </Text>
      <Stack gap="xs">
        {requirements.map(({ id, text, common }) => (
          <Card key={id} component="article" withBorder radius="lg" padding="sm" aria-label={text}>
            <MissingRequirement
              text={text}
              places={places}
              common={changed ? undefined : commonAnswer(places, { common })}
              answer={answers[id]}
              onAnswer={(answer) => onAnswer(id, answer)}
              disabled={disabled}
            />
            {isOffered(worded[id], answers[id]) && (
              <Worded
                answer={worded[id]}
                place={placeOf(places, worded[id])?.label ?? ""}
                disabled={disabled}
                onTake={() => onAnswer(id, worded[id])}
              />
            )}
          </Card>
        ))}
        {action}
      </Stack>
    </section>
  );
}

type WordedProps = { answer: Answer; place: string; disabled: boolean; onTake: () => void };

/** A text of the model for one requirement. */
function Worded({ answer, place, disabled, onTake }: WordedProps) {
  const { tr } = useProfileT();
  return (
    <Stack gap="xs" mt="sm" pt="sm" className="border-t border-border/60">
      <div>
        <Text size="xs" c="dimmed" className="[overflow-wrap:anywhere]">
          {tr("tailor.wordedFor", { place })}
        </Text>
        <Text size="sm" className="[overflow-wrap:anywhere]">
          {answer.text}
        </Text>
      </div>
      <div>
        <Button size="sm" className={TOUCH} variant="light" disabled={disabled} onClick={onTake}>
          {tr("tailor.useWorded")}
        </Button>
      </div>
    </Stack>
  );
}

type RowProps = {
  text: string;
  places: Place[];
  /** What one click adds to the skills. */
  common?: Answer;
  answer?: Answer;
  onAnswer: (answer?: Answer) => void;
  disabled: boolean;
};

function MissingRequirement({ text, places, common, answer, onAnswer, disabled }: RowProps) {
  const { tr } = useProfileT();
  const place = answer && placeOf(places, answer);

  if (!answer) {
    return (
      <Group justify="space-between" gap="xs">
        <Text size="sm" className="min-w-0 flex-1 basis-52 [overflow-wrap:anywhere]">
          {text}
        </Text>
        {common && (
          <Button
            size="sm"
            className={`${TOUCH} max-w-full`}
            variant="light"
            leftSection={<Plus size={15} />}
            disabled={disabled}
            onClick={() => onAnswer(common)}
          >
            {tr("tailor.addSkills", { skills: common.text })}
          </Button>
        )}
        {places.length > 0 && (
          <Button
            size="sm"
            className={TOUCH}
            variant="default"
            leftSection={<Plus size={15} />}
            disabled={disabled}
            onClick={() => onAnswer({ place: places.length === 1 ? places[0].key : "", text: "", added: false })}
          >
            {tr("tailor.haveIt")}
          </Button>
        )}
      </Group>
    );
  }

  // A place that is gone since asks for another one
  if (answer.added && place) {
    return (
      <Stack gap="xs">
        <Text size="xs" c="dimmed" className="[overflow-wrap:anywhere]">
          {text}
        </Text>
        <div>
          <Text size="xs" c="dimmed" className="[overflow-wrap:anywhere]">
            {tr("tailor.addedTo", { place: place.label })}
          </Text>
          <Text size="sm" className="whitespace-pre-line [overflow-wrap:anywhere]">
            {answer.text}
          </Text>
        </div>
        <Group gap="xs">
          {!answer.keywords && (
            <Button
              size="sm"
              className={TOUCH}
              variant="default"
              disabled={disabled}
              onClick={() => onAnswer({ ...answer, added: false })}
            >
              {tr("tailor.edit")}
            </Button>
          )}
          <Button size="sm" className={TOUCH} variant="default" disabled={disabled} onClick={() => onAnswer()}>
            {tr("tailor.remove")}
          </Button>
        </Group>
      </Stack>
    );
  }

  const inSection = (section: Place["section"]) =>
    places.filter((item) => item.section === section).map(({ key, label }) => ({ value: key, label }));
  const groups = (["work", "projects", "skills"] as const)
    .map((section) => ({ group: tr(`profileEditor.sections.${section}.title`), items: inSection(section) }))
    .filter(({ items }) => items.length > 0);
  const keyword = place?.section === "skills";

  return (
    <Stack gap="sm">
      <Text size="sm" className="[overflow-wrap:anywhere]">
        {text}
      </Text>
      <NativeSelect
        label={tr("tailor.where")}
        data={[{ value: "", label: tr("tailor.choosePlace"), disabled: true }, ...groups]}
        value={place?.key ?? ""}
        onChange={(event) => onAnswer({ ...answer, place: event.currentTarget.value })}
      />
      <Textarea
        label={tr(keyword ? "tailor.keyword" : "tailor.whatYouDid")}
        description={tr(keyword ? "tailor.keywordHint" : "tailor.whatYouDidHint")}
        autosize
        minRows={keyword ? 1 : 2}
        maxLength={place?.maxLength}
        value={answer.text}
        onChange={(event) => onAnswer({ ...answer, text: event.currentTarget.value })}
      />
      <Group gap="xs">
        <Button
          size="sm"
          className={TOUCH}
          variant="light"
          disabled={disabled || !isComplete(places, answer)}
          onClick={() => onAnswer({ ...answer, text: answer.text.trim(), added: true })}
        >
          {tr("tailor.add")}
        </Button>
        <Button size="sm" className={TOUCH} variant="default" onClick={() => onAnswer()}>
          {tr("profiles.cancel")}
        </Button>
      </Group>
    </Stack>
  );
}
