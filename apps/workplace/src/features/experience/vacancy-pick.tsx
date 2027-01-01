import { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { useNavigate } from "react-router";
import { Alert, Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ProfileDataService, VacanciesService } from "@repo/api-client";
import { useAuth } from "../../components/auth-guard";
import { PagedSelect } from "../lists/paged-select";
import { useNameLimit } from "../name-limit/name-limit-context";
import { usePlanOffer } from "../plans/offer-context";
import { nameLimitOf, profileLimitOf, validationMessages } from "../profile-data/api";
import { useNameDialog } from "../profile-data/components/name-dialog";
import { type NamedProfile, ProfileHeading } from "../profile-data/components/profile-heading";
import { useProfileT } from "../profile-data/i18n";
import { cleanResume, sameJson } from "../profile-data/model/document";
import { projectSchema } from "../profile-data/model/schema";
import type { JsonResume } from "../profile-data/model/types";
import { allSkills } from "../skills/pick";
import { skillsQuery } from "../skills/skills-query";
import { projectOf } from "../tailoring/model/edits";
import { useUnsavedChanges } from "../unsaved/use-unsaved-changes";
import { forVacancy } from "../vacancies/model";
import { gapsOf, type Note, partKey, type Picking, resumeOf, suggestedOf, unansweredOf } from "./model/for-vacancy";
import { offersOf } from "./model/pick";
import { OfferList, withPicked } from "./pick-window";

type Props = {
  picking: Picking;
  history: { content: JsonResume; version: string };
  /** Opens the form for another vacancy. */
  onAnother: () => void;
};

/** What AI ticked of the history for a vacancy: the person corrects it and gets a new resume. */
export function VacancyPick({ picking, history, onAnother }: Props) {
  const { tr } = useProfileT();
  const navigate = useNavigate();
  const client = useQueryClient();
  const { person } = useAuth();
  const { offerPlans } = usePlanOffer();
  const { tellNameLimit } = useNameLimit();
  const { ask: askNames, dialog: nameDialog } = useNameDialog();
  const { vacancy, vacancyId } = picking;
  const isSame = picking.experienceUpdatedAt === history.version;

  const offers = useMemo(() => offersOf(history.content, {}), [history.content]);
  const suggested = useMemo(() => suggestedOf(picking.picks, offers, isSame), [picking.picks, offers, isSame]);
  const [picked, setPicked] = useState(suggested.picked);
  const [done, setDone] = useState(false);
  useUnsavedChanges(!done && !sameJson(picked, suggested.picked));

  /** Whose name and look the resume takes: the one changed last, until another is chosen. */
  const latest = useQuery({
    queryKey: ["pick", "base"],
    queryFn: async (): Promise<NamedProfile | null> =>
      (await ProfileDataService.profileDataControllerFindPage(1)).items[0] ?? null,
    gcTime: 0,
  });
  const [chosen, setChosen] = useState<NamedProfile>();
  const base = chosen ?? latest.data;

  const requirements = useMemo(() => new Map(vacancy.requirements.map(({ id, text }) => [id, text])), [vacancy]);
  const gaps = useMemo(() => gapsOf(offers, picked), [offers, picked]);
  const unanswered = unansweredOf(vacancy.requirements, picked, suggested);
  const count = Object.keys(picked).length;
  const name = projectOf(vacancy);

  const whyOf = (note: Note | undefined) => {
    const shown = note?.requirementIds.flatMap((id) => requirements.get(id) ?? []) ?? [];
    if (!note || (!note.reason && shown.length === 0)) return null;
    return (
      <span className="block text-sm text-muted-foreground wrap-anywhere">
        {note.reason}
        {shown.length > 0 && <span className="block">{tr("pick.answers", { requirements: shown.join("; ") })}</span>}
      </span>
    );
  };

  const loadBase = async () => {
    if (base) {
      const { content, look } = await ProfileDataService.profileDataControllerFindOne(base.id);
      return { content: content as JsonResume, look: look ?? undefined };
    }
    // The first resume: what the account knows of the person
    const list = await client.fetchQuery(skillsQuery);
    const { name: fullName, email } = person;
    return { content: allSkills({ basics: { name: fullName, email } }, list, tr("skills.pick.other")), look: undefined };
  };

  const create = async () => {
    let createdId: string | undefined;
    let left = 0;
    await askNames({
      heading: tr("pick.create"),
      confirm: tr("profiles.create"),
      title: base?.title ?? tr("profiles.defaultTitle"),
      newFor: null,
      project: projectOf(vacancy, projectSchema.maxLength),
      submit: async ({ title, project }) => {
        try {
          const { content, look } = await loadBase();
          const made = resumeOf(content, history.content, picked);
          const created = await ProfileDataService.profileDataControllerCreate({
            title,
            project,
            content: cleanResume(made.content),
            look,
          });
          createdId = created.id;
          left = made.left;
          return undefined;
        } catch (error) {
          const nameLimit = nameLimitOf(error);
          if (nameLimit !== undefined) return tellNameLimit(nameLimit, "save");
          const limit = profileLimitOf(error);
          if (limit === undefined) return validationMessages(error).join("\n") || tr("profileEditor.saveFailed");
          const reason = tr("profiles.limitReached", { limit });
          offerPlans("PROFILES", reason);
          return reason;
        }
      },
    });
    if (createdId === undefined) return;
    if (left > 0) notifications.show({ color: "yellow", message: tr("experience.pick.noRoom", { count: left }) });
    if (vacancyId) {
      // By this the api knows that the edits of this resume are paid for, so it is worth a second try
      const remember = () => VacanciesService.vacanciesControllerAddProfile(vacancyId, createdId!);
      await remember().catch(remember).catch(() => undefined);
    }
    flushSync(() => setDone(true));
    navigate(`/profiles/${createdId}/tailor`, { state: vacancyId ? forVacancy(vacancyId) : null });
  };

  return (
    <Stack gap="lg">
      {nameDialog}
      <Group justify="space-between" align="flex-start" gap="sm">
        <Title order={2} size="h4" className="min-w-0 wrap-anywhere">
          {name || tr("letter.untitled")}
        </Title>
        <Button size="sm" variant="default" onClick={onAnother}>
          {tr("tailor.another")}
        </Button>
      </Group>
      {!isSame && <Alert color="orange">{tr("pick.changed")}</Alert>}
      <Text size="sm">{tr("pick.check")}</Text>
      {unanswered.length > 0 && (
        <Paper withBorder radius="lg" p="md">
          <Text size="sm" fw={600}>
            {tr("pick.unanswered")}
          </Text>
          <ul className="mt-1 list-disc pl-5 text-sm wrap-anywhere">
            {unanswered.map(({ id, text }) => (
              <li key={id}>{text}</li>
            ))}
          </ul>
          <Text size="sm" c="dimmed" mt={6}>
            {tr("pick.unansweredHint")}
          </Text>
        </Paper>
      )}
      {base ? (
        <PagedSelect<NamedProfile>
          label={tr("pick.base")}
          description={tr("pick.baseHint")}
          maw={480}
          value={base}
          onChange={(profile) => profile && setChosen(profile)}
          labelOf={({ title }) => title}
          renderItem={(profile) => <ProfileHeading profile={profile} size="sm" />}
          keyOf={(search) => ["profiles", { search }]}
          fetchPage={(search, cursor, signal) =>
            ProfileDataService.profileDataControllerFindPage(undefined, cursor, search, undefined, undefined, undefined, undefined, undefined, signal)
          }
          notFound={tr("resumeEditor.noProfileMatch")}
        />
      ) : (
        latest.data === null && <Text size="sm">{tr("pick.noBase")}</Text>
      )}
      {gaps.size > 0 && (
        <Alert color="orange" role="status">
          {tr("pick.gaps", { count: gaps.size })}
        </Alert>
      )}
      <OfferList
        offers={offers}
        picked={picked}
        onPick={(key, parts) => setPicked((now) => withPicked(now, key, parts))}
        startsOpen={({ key }) => (suggested.picked[key]?.length ?? 0) > 0}
        noteOf={({ key }) => {
          const gap = gaps.get(key);
          return (
            <>
              {whyOf(suggested.notes.get(key))}
              {gap && <span className="block text-sm text-orange-800">{tr("pick.gap", gap)}</span>}
            </>
          );
        }}
        partNoteOf={({ key }, part) => whyOf(suggested.notes.get(partKey(key, part.key)))}
      />
      <div className="sticky bottom-0 z-10 border-t border-border/60 bg-background py-3 pr-12">
        <Group justify="space-between" gap="sm">
          <Text size="sm" c="dimmed" role="status">
            {tr("pick.chosen", { count })}
          </Text>
          <Button disabled={count === 0 || latest.isPending} onClick={() => void create()}>
            {tr("pick.create")}
          </Button>
        </Group>
      </div>
    </Stack>
  );
}
