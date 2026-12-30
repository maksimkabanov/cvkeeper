import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router";
import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { ArrowLeft, Search } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { ProfileDataService } from "@repo/api-client";
import { usePageTitle } from "../features/page-title/use-page-title";
import { useNameLimit } from "../features/name-limit/name-limit-context";
import { nameLimitOf, statusOf } from "../features/profile-data/api";
import { SECTION_IDS } from "../features/profile-data/components/sections";
import { useProfileT } from "../features/profile-data/i18n";
import { keepChoice } from "../features/profile-data/components/use-profile-choice";
import { choicePath, chosenOf } from "../features/profile-data/model/choice";
import {
  bySection,
  changeKey,
  chosenChanges,
  placeKeys,
  possibleChanges,
  shorten,
  withChosen,
  type ProfileChanges,
  type ReplacePreview,
  type ReplaceQuery,
  type Skipped,
  type TextChange,
} from "../features/profile-data/model/replace";
import { replaceTextSchema } from "../features/profile-data/model/schema";
import { preferenceOf } from "../features/preferences/preferences";
import { sharedProfiles } from "../features/resume-links/shared-profiles";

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

/** The profiles are chosen in the list first: without them it leads there. */
export function ProfileReplacePage() {
  const profileIds = chosenOf(useLocation().state);
  if (profileIds.length === 0) return <Navigate to={choicePath("replace")} replace />;
  return <ReplaceIn profileIds={profileIds} />;
}

/** Finds a text in the given profiles, shows every match and replaces the chosen ones. */
function ReplaceIn({ profileIds }: { profileIds: string[] }) {
  const { tr } = useProfileT();
  usePageTitle(tr("profileReplace.title"));
  const [query, setQuery] = useState<ReplaceQuery>({
    find: "",
    replacement: "",
    matchCase: false,
    wholeWords: true,
  });
  const { tellNameLimit } = useNameLimit();
  /** The matches with the query they were found with. */
  const [found, setFound] = useState<{ query: ReplaceQuery; preview: ReplacePreview }>();
  const [skipped, setSkipped] = useState<Skipped>(new Set());

  /** Another query makes the matches on the screen stale. */
  const change = (part: Partial<ReplaceQuery>) => {
    setQuery((current) => ({ ...current, ...part }));
    setFound(undefined);
  };

  const ready = query.find.trim() !== "";

  const fail = () =>
    notifications.show({ color: "red", message: tr("profiles.errorGeneric") });

  /** Shows the matches, or says why it cannot. */
  const finding = useMutation({
    mutationFn: (asked: ReplaceQuery) =>
      ProfileDataService.profileDataControllerPreviewReplace({ ...asked, profileIds }),
    onSuccess: (preview, asked) => {
      setSkipped(new Set());
      setFound({ query: asked, preview });
    },
    onError: () => {
      setFound(undefined);
      fail();
    },
  });

  const chosen = found ? chosenChanges(found.preview.profiles, skipped) : [];
  const count = chosen.reduce((sum, { paths }) => sum + paths.length, 0);

  const replacing = useMutation({
    mutationFn: ({ asked, profiles }: { asked: ReplaceQuery; profiles: typeof chosen }) =>
      ProfileDataService.profileDataControllerReplace({ ...asked, profiles }),
    onSuccess: (done) => {
      setFound(undefined);
      notifications.show({
        color: "green",
        message: tr("profileReplace.done", { changes: done.changes, profiles: done.profiles }),
      });
    },
    onError: async (error, { asked }) => {
      const names = nameLimitOf(error);
      if (names !== undefined) {
        tellNameLimit(names, "save");
      } else if (statusOf(error) === 409) {
        notifications.show({ color: "yellow", message: tr("profileReplace.stale") });
        await finding.mutateAsync(asked).catch(() => {});
      } else {
        fail();
      }
    },
  });
  const checking = useMutation({ mutationFn: sharedProfiles });
  const busy = finding.isPending || replacing.isPending || checking.isPending;

  const onFind = (event: FormEvent) => {
    event.preventDefault();
    if (!busy && ready) finding.mutate(query);
  };

  const replace = () => {
    if (found && !busy && count > 0) replacing.mutate({ asked: found.query, profiles: chosen });
  };

  /** Asks first when readers of shared profiles would see the change at once. */
  const onReplace = async () => {
    if (busy || !preferenceOf("warnAboutReaders")) return replace();
    const links = await checking.mutateAsync(chosen.map(({ id }) => id));
    if (links === "signedOut") return;
    const read = new Set(links?.filter(({ opens }) => opens).map(({ profileDataId }) => profileDataId));
    if (links && read.size === 0) return replace();
    const titles = (found?.preview.profiles ?? []).filter(({ id }) => read.has(id)).map(({ title }) => title);
    modals.openConfirmModal({
      title: tr(links ? "share.replace.title" : "share.unknown.title"),
      children: (
        <Text size="sm" className="[overflow-wrap:anywhere]">
          {links ? tr("share.replace.text", { titles: titles.join(", ") }) : tr("share.unknown.text")}
        </Text>
      ),
      labels: { confirm: tr("profileReplace.replace"), cancel: tr("profiles.cancel") },
      onConfirm: () => replace(),
    });
  };

  return (
    <Stack gap="lg" maw={900}>
      <div>
        <Anchor component={Link} to="/profiles" size="sm" c="dimmed">
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {tr("profileEditor.back")}
          </span>
        </Anchor>
        <Title order={1} size="h2" mt="xs">
          {tr("profileReplace.title")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("profileReplace.description")}
        </Text>
        <Text size="sm" mt="xs">
          {tr("profiles.choice.chosen", { count: profileIds.length })}
          {" · "}
          <Anchor
            component={Link}
            to={choicePath("replace")}
            onClick={() => keepChoice("replace", profileIds)}
            size="sm"
            underline="always"
          >
            {tr("profiles.choice.change")}
          </Anchor>
        </Text>
      </div>

      <form onSubmit={onFind}>
        <fieldset disabled={busy} className="m-0 min-w-0 border-0 p-0">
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
              loading={finding.isPending && !replacing.isPending}
              disabled={!ready}
            >
              {tr("profileReplace.search")}
            </Button>
          </Group>
        </fieldset>
      </form>

      {found && found.preview.profiles.length === 0 && (
        <Alert color="gray">{tr("profileReplace.nothing")}</Alert>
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
                disabled={busy}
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
                loading={replacing.isPending || checking.isPending}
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
