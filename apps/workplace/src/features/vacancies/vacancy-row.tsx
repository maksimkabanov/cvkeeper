import { useId, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ActionIcon, Anchor, Button, Group, Loader, Text } from "@mantine/core";
import { ChevronDown, FileText, History, Sparkles, Trash2 } from "lucide-react";
import { VacanciesService } from "@repo/api-client";
import { useProfileT } from "../profile-data/i18n";
import { opensLetter } from "../tailoring/model/letter";
import { projectOf } from "../tailoring/model/edits";
import type { Vacancy } from "./model";

type Props = {
  vacancy: Vacancy;
  /** Each asks which profile it is for; without one it is not offered. */
  onTailor?: () => void;
  onLetter?: () => void;
  /** Picks a new resume for it from the history of the person. */
  onPick?: () => void;
  onDelete: () => void;
};

/** A vacancy with what was made for it and what can be made next. */
export function VacancyRow({ vacancy, onTailor, onLetter, onPick, onDelete }: Props) {
  const { tr, locale } = useProfileT();
  const { id, profiles, tailorings, letters } = vacancy;
  const name = projectOf(vacancy) || tr("letter.untitled");
  const [opened, setOpened] = useState(false);
  const [text, setText] = useState<string>();
  const [failed, setFailed] = useState(false);
  const textId = useId();
  const used = new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(vacancy.usedAt));

  const toggle = () => {
    setOpened(!opened);
    if (opened || text !== undefined) return;
    setFailed(false);
    VacanciesService.vacanciesControllerOne(id).then(
      (loaded) => setText(loaded.text),
      () => setFailed(true),
    );
  };
  /** The names of the buttons say which vacancy they are of. */
  const named = (action: string) => `${action}: ${name}`;

  return (
    <li className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Text fw={600} className="wrap-anywhere">
            {name}
          </Text>
          <Text size="sm" c="dimmed">
            {used}
          </Text>
        </div>
        <ActionIcon
          size={30}
          variant="subtle"
          color="red"
          className="pointer-coarse:size-10"
          aria-label={named(tr("vacancies.delete"))}
          onClick={onDelete}
        >
          <Trash2 size={14} />
        </ActionIcon>
      </div>
      <Made label={tr("vacancies.resumes")}>
        {profiles.map((profile) => (
          <Anchor key={profile.id} component={Link} to={`/profiles/${profile.id}`} size="sm">
            {profile.title}
          </Anchor>
        ))}
      </Made>
      <Made label={tr("vacancies.edits")}>
        {tailorings.map(({ profileId, profileTitle }) => (
          <Anchor key={profileId} component={Link} to={`/profiles/${profileId}/tailor`} size="sm">
            {profileTitle}
          </Anchor>
        ))}
      </Made>
      <Made label={tr("vacancies.letters")}>
        {letters.map((letter) => (
          <Anchor
            key={letter.id}
            component={Link}
            to={`/profiles/${letter.profileId}/letter`}
            state={opensLetter(letter.id)}
            size="sm"
          >
            {letter.profileTitle}
          </Anchor>
        ))}
      </Made>
      {vacancy.more && (
        <Text size="sm" c="dimmed">
          {tr("vacancies.more")}
        </Text>
      )}
      <div>
        <Group gap={6}>
          {onTailor && (
            <Button
              size="xs"
              variant="light"
              className="pointer-coarse:h-10"
              leftSection={<Sparkles size={14} />}
              aria-label={named(tr("vacancies.tailor"))}
              onClick={onTailor}
            >
              {tr("vacancies.tailor")}
            </Button>
          )}
          {onPick && (
            <Button
              size="xs"
              variant="default"
              className="pointer-coarse:h-10"
              leftSection={<History size={14} />}
              aria-label={named(tr("pick.open"))}
              onClick={onPick}
            >
              {tr("pick.open")}
            </Button>
          )}
          {onLetter && (
            <Button
              size="xs"
              variant="default"
              className="pointer-coarse:h-10"
              leftSection={<FileText size={14} />}
              aria-label={named(tr("vacancies.letter"))}
              onClick={onLetter}
            >
              {tr("vacancies.letter")}
            </Button>
          )}
          <Button
            size="xs"
            variant="subtle"
            className="pointer-coarse:h-10"
            rightSection={<ChevronDown size={14} className={opened ? "rotate-180" : undefined} />}
            aria-label={named(tr("vacancies.text"))}
            aria-expanded={opened}
            aria-controls={textId}
            onClick={toggle}
          >
            {tr("vacancies.text")}
          </Button>
        </Group>
        <div id={textId} hidden={!opened} className="mt-3">
          {text !== undefined ? (
            <Text size="sm" className="wrap-anywhere whitespace-pre-wrap">
              {text}
            </Text>
          ) : failed ? (
            <Text size="sm" c="red" role="alert">
              {tr("vacancies.textFailed")}
            </Text>
          ) : (
            opened && <Loader size="sm" />
          )}
        </div>
      </div>
    </li>
  );
}

/** Links to what was made for a vacancy; nothing when there are none. */
function Made({ label, children }: { label: string; children: ReactNode[] }) {
  if (children.length === 0) return null;
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 wrap-anywhere">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      {children}
    </div>
  );
}
