import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Center,
  Checkbox,
  Loader,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { ProfileDataService, ResumesService } from "@repo/api-client";
import { allPages, useInfiniteList, type FetchPage } from "../../lists/infinite-list";
import { LoadMore } from "../../lists/load-more";
import { personalOrgId } from "../api";
import { useProfileT } from "../i18n";
import { resumeTitlesByProfile, type ReplaceScope } from "../model/replace";
import { replaceProfilesSchema, titleSchema } from "../model/schema";
import type { ProfileDataSummary } from "../model/types";

const MAX_PROFILES = replaceProfilesSchema.maxItems ?? Infinity;
const RESUME_PAGE = 100;

/** The profiles with a checkbox each, and the resumes that change with them. */
function ProfileChoice({
  chosen,
  onChange,
}: {
  chosen: ReadonlySet<string>;
  onChange: (chosen: ReadonlySet<string>) => void;
}) {
  const { tr } = useProfileT();
  const [search, setSearch] = useState("");
  const [query] = useDebouncedValue(search.trim(), 300);
  /** Undefined while unknown: the list works without it. */
  const [resumes, setResumes] = useState<Map<string, string[]>>();

  const fetchPage = useMemo<FetchPage<ProfileDataSummary>>(
    () => async (cursor) =>
      ProfileDataService.profileDataControllerFindPage(
        await personalOrgId(),
        undefined,
        cursor,
        query || undefined,
      ),
    [query],
  );
  const list = useInfiniteList(fetchPage);

  useEffect(() => {
    let current = true;
    allPages(async (cursor) =>
      ResumesService.resumesControllerFindPage(await personalOrgId(), RESUME_PAGE, cursor),
    ).then(
      (items) => current && setResumes(resumeTitlesByProfile(items)),
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, []);

  const toggle = (id: string, isChosen: boolean) => {
    const next = new Set(chosen);
    if (isChosen) next.add(id);
    else next.delete(id);
    onChange(next);
  };

  const usage = (id: string) => {
    if (!resumes) return undefined;
    const titles = resumes.get(id);
    return titles
      ? tr("profileReplace.scope.resumes", { titles: titles.join(", ") })
      : tr("profileReplace.scope.noResumes");
  };

  return (
    <Card withBorder radius="lg" padding="md">
      <TextInput
        aria-label={tr("profileReplace.scope.search")}
        placeholder={tr("profileReplace.scope.search")}
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
        // Enter would submit the form around it.
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
        maxLength={titleSchema.maxLength}
      />
      <div className="mt-3 max-h-72 overflow-y-auto">
        {list.failed && !list.items ? (
          <Alert color="red" title={tr("profiles.loadFailed")}>
            <Button size="xs" variant="light" color="red" onClick={list.reload}>
              {tr("profiles.retry")}
            </Button>
          </Alert>
        ) : !list.items ? (
          <Center py="md">
            <Loader size="sm" />
          </Center>
        ) : (
          <>
            {list.items.length === 0 && (
              <Text size="sm" c="dimmed">
                {tr("profileReplace.scope.noProfiles")}
              </Text>
            )}
            <Stack gap="sm">
              {list.items.map((profile) => (
                <Checkbox
                  key={profile.id}
                  checked={chosen.has(profile.id)}
                  disabled={!chosen.has(profile.id) && chosen.size >= MAX_PROFILES}
                  onChange={(event) => toggle(profile.id, event.currentTarget.checked)}
                  styles={{ labelWrapper: { minWidth: 0, flex: 1 } }}
                  label={<span className="[overflow-wrap:anywhere]">{profile.title}</span>}
                  description={
                    <span className="[overflow-wrap:anywhere]">{usage(profile.id)}</span>
                  }
                />
              ))}
            </Stack>
            <LoadMore
              hasMore={list.hasMore}
              loading={list.loading}
              failed={list.failed}
              onLoadMore={list.loadMore}
            />
          </>
        )}
      </div>
      <Text size="sm" c="dimmed" mt="sm">
        {tr("profileReplace.scope.count", { count: chosen.size })}
      </Text>
    </Card>
  );
}

/** Where to search: in all profiles or in the ones the user checks. */
export function ReplaceScopePicker({
  scope,
  disabled,
  onChange,
}: {
  scope: ReplaceScope;
  disabled: boolean;
  onChange: (scope: ReplaceScope) => void;
}) {
  const { tr } = useProfileT();
  return (
    <Stack gap="sm">
      <SegmentedControl
        className="self-start"
        aria-label={tr("profileReplace.scope.label")}
        disabled={disabled}
        value={scope.all ? "all" : "chosen"}
        onChange={(value) => onChange({ ...scope, all: value === "all" })}
        data={[
          { value: "all", label: tr("profileReplace.scope.all") },
          { value: "chosen", label: tr("profileReplace.scope.chosen") },
        ]}
      />
      {!scope.all && (
        <ProfileChoice
          chosen={scope.chosen}
          onChange={(chosen) => onChange({ all: false, chosen })}
        />
      )}
    </Stack>
  );
}
