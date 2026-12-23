import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  Loader,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { ArrowLeft, Search } from "lucide-react";
import { ProfileDataService, ResumesService } from "@repo/api-client";
import { usePageTitle } from "../features/page-title/use-page-title";
import { allPages } from "../features/lists/infinite-list";
import { statusOf } from "../features/profile-data/api";
import { SECTION_IDS } from "../features/profile-data/components/sections";
import { useProfileT } from "../features/profile-data/i18n";
import {
  bySection,
  changeKey,
  chosenChanges,
  chosenResumeIds,
  placeKeys,
  possibleChanges,
  profileIdsOf,
  resolveChosen,
  shorten,
  withChosen,
  type ProfileChanges,
  type ReplacePreview,
  type ReplaceQuery,
  type ReplaceResume,
  type Skipped,
  type TextChange,
} from "../features/profile-data/model/replace";
import { replaceTextSchema } from "../features/profile-data/model/schema";
import { preferenceOf } from "../features/preferences/preferences";
import { openLinksOf } from "../features/resume-links/api";
import { useResumeLinks } from "../features/resume-links/links-context";

const RESUME_PAGE = 100;

const titlesOf = (resumes: ReplaceResume[]) => resumes.map(({ title }) => title).join(", ");

/** The text of one change: what goes is struck through, what comes follows it. */
function ChangeText({ change, replacement }: { change: TextChange; replacement: string }) {
  return (
    <Text size="sm" className="whitespace-pre-line [overflow-wrap:anywhere]">
      {shorten(change.segments).map((segment, index) =>
        segment.match ? (
          <span key={index}>
            <del className="rounded-sm bg-red-100 px-0.5 text-red-800">{segment.text}</del>
            {replacement && !change.removal && (
              <ins className="ml-0.5 rounded-sm bg-green-100 px-0.5 text-green-800 no-underline">
                {replacement}
              </ins>
            )}
          </span>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </Text>
  );
}

function ProfileMatches({
  profile,
  replacement,
  skipped,
  disabled,
  onChoose,
}: {
  profile: ProfileChanges;
  replacement: string;
  skipped: Skipped;
  disabled: boolean;
  onChoose: (paths: string[], chosen: boolean) => void;
}) {
  const { tr } = useProfileT();
  const possible = possibleChanges(profile).map(({ path }) => path);
  const chosen = possible.filter((path) => !skipped.has(changeKey(profile.id, path)));

  return (
    <Card withBorder radius="lg" padding="md">
      <Checkbox
        checked={possible.length > 0 && chosen.length === possible.length}
        indeterminate={chosen.length > 0 && chosen.length < possible.length}
        disabled={disabled || possible.length === 0}
        onChange={(event) => onChoose(possible, event.currentTarget.checked)}
        label={
          <Text fw={600} component="span" className="[overflow-wrap:anywhere]">
            {profile.title}
          </Text>
        }
      />
      <Stack gap="sm" mt="sm" className="border-t border-border/60 pt-3">
        {bySection(profile.changes, SECTION_IDS).map((change) => {
          const place = placeKeys(change.path);
          return (
            <Checkbox
              key={change.path}
              checked={!change.invalid && !skipped.has(changeKey(profile.id, change.path))}
              disabled={disabled || change.invalid}
              onChange={(event) => onChoose([change.path], event.currentTarget.checked)}
              styles={{ labelWrapper: { minWidth: 0, flex: 1 } }}
              label={
                <>
                  <Text size="xs" c="dimmed" className="[overflow-wrap:anywhere]">
                    {[tr(place.section), change.entry, tr(place.field)].filter(Boolean).join(" · ")}
                  </Text>
                  <ChangeText change={change} replacement={replacement} />
                  {change.invalid ? (
                    <Badge color="red" variant="light" tt="none" mt={4}>
                      {tr("profileReplace.invalid")}
                    </Badge>
                  ) : (
                    change.removal && (
                      <Badge color="gray" variant="light" tt="none" mt={4}>
                        {tr(`profileReplace.removal.${change.removal}`)}
                      </Badge>
                    )
                  )}
                </>
              }
            />
          );
        })}
      </Stack>
    </Card>
  );
}

/**
 * The resumes chosen on the resumes page, read anew: since then one may have
 * been deleted or switched to another profile. Idle when none were chosen.
 */
function useChosenResumes() {
  const { state } = useLocation();
  const ids = useMemo(() => chosenResumeIds(state), [state]);
  const [resumes, setResumes] = useState<ReplaceResume[]>();
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!ids) return;
    let current = true;
    setResumes(undefined);
    setFailed(false);
    allPages((cursor) =>
      ResumesService.resumesControllerFindPage(RESUME_PAGE, cursor),
    ).then(
      (items) => current && setResumes(items),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [ids, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const resolved = useMemo(
    () => (ids && resumes ? resolveChosen(resumes, ids) : undefined),
    [ids, resumes],
  );
  return { all: ids === undefined, resolved, failed, reload };
}

/** Says where the text is looked for, and what else changes with it. */
function ReplaceScopeNote({ scope }: { scope: ReturnType<typeof useChosenResumes> }) {
  const { tr } = useProfileT();
  const { all, resolved, failed, reload } = scope;
  if (all) {
    return (
      <Text size="sm" c="dimmed">
        {tr("profileReplace.scope.all")}
      </Text>
    );
  }
  if (failed) {
    return (
      <Alert color="red" title={tr("resumes.loadFailed")}>
        <Button size="xs" variant="light" color="red" onClick={reload}>
          {tr("resumes.retry")}
        </Button>
      </Alert>
    );
  }
  if (!resolved) return <Loader size="sm" />;
  if (resolved.gone) {
    return (
      <Alert color="yellow">
        <Stack gap="xs" align="flex-start">
          {tr("profileReplace.scope.gone")}
          <Button component={Link} to="/resumes" size="xs" variant="light" color="yellow">
            {tr("resumeEditor.back")}
          </Button>
        </Stack>
      </Alert>
    );
  }
  return (
    <Stack gap="sm">
      <Text size="sm" className="[overflow-wrap:anywhere]">
        {tr("profileReplace.scope.chosen", { titles: titlesOf(resolved.chosen) })}
      </Text>
      {resolved.shared.length > 0 && (
        <Alert color="yellow" className="[overflow-wrap:anywhere]">
          {tr("profileReplace.scope.shared", { titles: titlesOf(resolved.shared) })}
        </Alert>
      )}
    </Stack>
  );
}

/** Finds a text in all profiles or the ones chosen resumes show, shows every match and replaces the chosen ones. */
export function ProfileReplacePage() {
  const { tr } = useProfileT();
  usePageTitle(tr("profileReplace.title"));
  const [query, setQuery] = useState<ReplaceQuery>({
    find: "",
    replacement: "",
    matchCase: false,
    wholeWords: true,
  });
  const scope = useChosenResumes();
  const { latestLinks } = useResumeLinks();
  /** The matches with the query they were found with. */
  const [found, setFound] = useState<{ query: ReplaceQuery; preview: ReplacePreview }>();
  const [skipped, setSkipped] = useState<Skipped>(new Set());
  const [busy, setBusy] = useState<"find" | "replace">();

  /** Another query makes the matches on the screen stale. */
  const change = (part: Partial<ReplaceQuery>) => {
    setQuery((current) => ({ ...current, ...part }));
    setFound(undefined);
  };

  const ready =
    query.find.trim() !== "" &&
    (scope.all || (scope.resolved !== undefined && !scope.resolved.gone));

  const fail = () =>
    notifications.show({ color: "red", message: tr("profiles.errorGeneric") });

  /** Shows the matches, or says why it cannot. */
  const load = async (askedQuery: ReplaceQuery) => {
    // Never all profiles because the chosen resumes are unknown.
    if (!scope.all && !scope.resolved) return;
    try {
      const preview = await ProfileDataService.profileDataControllerPreviewReplace({
        ...askedQuery,
        profileIds: scope.resolved && profileIdsOf(scope.resolved.chosen),
      });
      setSkipped(new Set());
      setFound({ query: askedQuery, preview });
    } catch (error) {
      setFound(undefined);
      if (statusOf(error) === 404 && !scope.all) {
        // A profile was deleted, so its resumes changed too: read them again.
        scope.reload();
        notifications.show({ color: "yellow", message: tr("profileReplace.scope.changed") });
      } else {
        fail();
      }
    }
  };

  const onFind = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !ready) return;
    setBusy("find");
    await load(query);
    setBusy(undefined);
  };

  const chosen = found ? chosenChanges(found.preview.profiles, skipped) : [];
  const count = chosen.reduce((sum, { paths }) => sum + paths.length, 0);

  const replace = async () => {
    if (!found || busy || count === 0) return;
    setBusy("replace");
    try {
      const done = await ProfileDataService.profileDataControllerReplace({
        ...found.query,
        profiles: chosen,
      });
      setFound(undefined);
      notifications.show({
        color: "green",
        message: tr("profileReplace.done", { changes: done.changes, profiles: done.profiles }),
      });
    } catch (error) {
      if (statusOf(error) === 409) {
        notifications.show({ color: "yellow", message: tr("profileReplace.stale") });
        await load(found.query);
      } else {
        fail();
      }
    } finally {
      setBusy(undefined);
    }
  };

  /** Asks first when readers of shared profiles would see the change at once. */
  const onReplace = async () => {
    if (busy || !preferenceOf("warnAboutReaders")) return replace();
    setBusy("replace");
    const links = await latestLinks();
    setBusy(undefined);
    const shared = (found?.preview.profiles ?? []).filter(
      ({ id }) => chosen.some((profile) => profile.id === id) && openLinksOf(links, id).length > 0,
    );
    if (shared.length === 0) return replace();
    modals.openConfirmModal({
      title: tr("share.replace.title"),
      children: (
        <Text size="sm" className="[overflow-wrap:anywhere]">
          {tr("share.replace.text", { titles: shared.map(({ title }) => title).join(", ") })}
        </Text>
      ),
      labels: { confirm: tr("profileReplace.replace"), cancel: tr("profiles.cancel") },
      onConfirm: () => void replace(),
    });
  };

  return (
    <Stack gap="lg" maw={900}>
      <div>
        <Anchor component={Link} to={scope.all ? "/profiles" : "/resumes"} size="sm" c="dimmed">
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {tr(scope.all ? "profileEditor.back" : "resumeEditor.back")}
          </span>
        </Anchor>
        <Title order={2} mt="xs">
          {tr("profileReplace.title")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("profileReplace.description")}
        </Text>
      </div>

      <ReplaceScopeNote scope={scope} />

      <form onSubmit={(event) => void onFind(event)}>
        <fieldset disabled={busy !== undefined} className="m-0 min-w-0 border-0 p-0">
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label={tr("profileReplace.find")}
              placeholder="Microfrontends"
              value={query.find}
              onChange={(event) => change({ find: event.currentTarget.value })}
              maxLength={replaceTextSchema.maxLength}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
            <TextInput
              label={tr("profileReplace.replacement")}
              placeholder="Micro-Frontends"
              value={query.replacement}
              onChange={(event) => change({ replacement: event.currentTarget.value })}
              maxLength={replaceTextSchema.maxLength}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </SimpleGrid>
          <Group justify="space-between" mt="md" gap="md">
            <Group gap="md">
              <Checkbox
                label={tr("profileReplace.wholeWords")}
                checked={query.wholeWords}
                onChange={(event) => change({ wholeWords: event.currentTarget.checked })}
              />
              <Checkbox
                label={tr("profileReplace.matchCase")}
                checked={query.matchCase}
                onChange={(event) => change({ matchCase: event.currentTarget.checked })}
              />
            </Group>
            <Button
              type="submit"
              leftSection={<Search size={16} />}
              loading={busy === "find"}
              disabled={!ready}
            >
              {tr("profileReplace.search")}
            </Button>
          </Group>
        </fieldset>
      </form>

      {found && found.preview.profiles.length === 0 && (
        <Alert color="gray">{tr(scope.all ? "profileReplace.nothing" : "profileReplace.scope.nothing")}</Alert>
      )}

      {found && found.preview.profiles.length > 0 && (
        <>
          {found.preview.truncated && (
            <Alert color="yellow">{tr("profileReplace.truncated")}</Alert>
          )}
          {!found.query.replacement && (
            <Alert color="yellow">{tr("profileReplace.deletes")}</Alert>
          )}
          <Stack gap="md">
            {found.preview.profiles.map((profile) => (
              <ProfileMatches
                key={profile.id}
                profile={profile}
                replacement={found.query.replacement}
                skipped={skipped}
                disabled={busy !== undefined}
                onChoose={(paths, isChosen) =>
                  setSkipped((current) => withChosen(current, profile.id, paths, isChosen))
                }
              />
            ))}
          </Stack>
          <div className="sticky bottom-0 border-t border-border/60 bg-background py-3 pr-14">
            <Group justify="space-between" gap="sm">
              <Text size="sm" c="dimmed">
                {tr("profileReplace.chosen", { changes: count, profiles: chosen.length })}
              </Text>
              <Button
                onClick={() => void onReplace()}
                loading={busy === "replace"}
                disabled={count === 0}
              >
                {tr("profileReplace.replace")}
              </Button>
            </Group>
          </div>
        </>
      )}
    </Stack>
  );
}
