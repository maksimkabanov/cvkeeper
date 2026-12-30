import { useState } from "react";
import { Link } from "react-router";
import { ActionIcon, Alert, Badge, Button, Group, Paper, Stack, Text, TextInput, Title } from "@mantine/core";
import { useClipboard, useDebouncedValue } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { Check, Copy, ExternalLink, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { ResumeLinksService } from "@repo/api-client";
import { LoadFailed } from "../components/load-failed";
import { PageLoader } from "../components/page-loader";
import { useCompany } from "../features/company/use-company";
import { LoadMore } from "../features/lists/load-more";
import { usePageTitle } from "../features/page-title/use-page-title";
import { statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";
import { linkAddress, type ResumeLink } from "../features/resume-links/api";
import { useResumeLinks } from "../features/resume-links/links-context";
import { useFoundLinks, useLinkChanges } from "../features/resume-links/links-queries";

/** So few links are seen at a glance, without a search. */
const SEARCH_FROM = 5;

/** As long as a title may be; the api refuses a longer search. */
const SEARCH_MAX_LENGTH = 200;

/** Every link the user answers for, in a company those of all managers. New ones are made in a profile. */
export function LinksPage() {
  const { tr } = useProfileT();
  usePageTitle(tr("links.title"));
  const { manages } = useCompany();
  const [search, setSearch] = useState("");
  const [typed] = useDebouncedValue(search.trim(), 300);
  // An emptied field shows all of them at once
  const query = search.trim() && typed;
  const { items, blocked, hasMore, loading, failed, loadMore, reload } = useFoundLinks(query);
  const searchLabel = tr(manages ? "links.searchCompany" : "links.search");

  return (
    <Stack gap="lg" maw={900}>
      <div>
        <Title order={1} size="h2">{tr("links.title")}</Title>
        <Text c="dimmed" mt={4}>
          {tr(manages ? "links.company" : "links.description")}
        </Text>
      </div>
      {blocked && (
        <Alert color="red" title={tr("share.blocked.title")}>
          {tr("share.blocked.text")}
        </Alert>
      )}
      {(search || typed || (items && (items.length > SEARCH_FROM || hasMore))) && (
        <TextInput
          type="search"
          leftSection={<Search size={16} />}
          placeholder={searchLabel}
          aria-label={searchLabel}
          value={search}
          maxLength={SEARCH_MAX_LENGTH}
          onChange={(event) => setSearch(event.currentTarget.value)}
          className="w-full md:w-80"
        />
      )}
      {!items || (items.length === 0 && loading) ? (
        failed ? <LoadFailed title={tr("share.loadFailed")} onRetry={reload} /> : <PageLoader />
      ) : items.length === 0 && !hasMore && !query ? (
        <Paper withBorder radius="lg" p="xl">
          <Stack align="center" gap="md">
            <Text ta="center">{tr("links.empty")}</Text>
            <Button component={Link} to="/profiles">
              {tr("resumeEditor.toProfiles")}
            </Button>
          </Stack>
        </Paper>
      ) : items.length === 0 ? hasMore ? null : (
        <Text c="dimmed" role="status">
          {tr("links.nothing")}
        </Text>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border">
          {items.map((link) => (
            <LinkRow key={link.id} link={link} />
          ))}
        </ul>
      )}
      {items && <LoadMore hasMore={hasMore} loading={loading} failed={failed} onLoadMore={loadMore} />}
    </Stack>
  );
}

/** Whose resume a link opens, for whom, and what is done with it. */
function LinkRow({ link }: { link: ResumeLink }) {
  const { tr, locale } = useProfileT();
  const { share } = useResumeLinks();
  const { removed, reload } = useLinkChanges();
  const clipboard = useClipboard();
  const { id, code, profileDataId, profileDataTitle: title, employeeName, anonymous, alias } = link;
  const address = linkAddress(code);
  const changed = new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(link.updatedAt));

  const remove = async () => {
    try {
      await ResumeLinksService.resumeLinksControllerRemove(id);
      removed(id);
    } catch (error) {
      // Deleted on another device
      if (statusOf(error) === 404) return reload();
      notifications.show({ color: "red", message: tr("share.changeFailed") });
    }
  };
  const askToRemove = () =>
    modals.openConfirmModal({
      title: tr("share.delete"),
      children: <Text size="sm">{tr("share.deleteText")}</Text>,
      labels: { confirm: tr("share.delete"), cancel: tr("profiles.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => void remove(),
    });
  /** The names of the buttons say which link they are of. */
  const named = (action: string) => `${action}: ${title}`;

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="min-w-0 flex-[1_1_16rem]">
        <Text fw={600} className="wrap-anywhere">
          {employeeName ?? title}
        </Text>
        <Text size="sm" c="dimmed" className="wrap-anywhere">
          {[employeeName && title, tr("links.changed", { date: changed })].filter(Boolean).join(" · ")}
        </Text>
        <Group gap={6} mt={6}>
          <Badge variant="light" tt="none">
            {tr(`share.access.${link.access}.label`)}
          </Badge>
          {anonymous && (
            <Badge variant="outline" color="dark" tt="none">
              {alias ? tr("links.alias", { alias }) : tr("links.initials")}
            </Badge>
          )}
          {!link.mine && (
            <Badge variant="outline" color="dark" tt="none">
              {tr("links.created")}
            </Badge>
          )}
          {!link.opens && (
            <Badge variant="outline" color="red" tt="none">
              {tr("links.closed")}
            </Badge>
          )}
        </Group>
      </div>
      {/* In one row on a phone */}
      <Group gap={4}>
        <Button
          size="xs"
          variant="light"
          className="pointer-coarse:h-10"
          leftSection={clipboard.copied ? <Check size={14} /> : <Copy size={14} />}
          aria-label={named(tr(clipboard.copied ? "share.copied" : "share.copy"))}
          onClick={() => clipboard.copy(address)}
        >
          {tr(clipboard.copied ? "share.copied" : "share.copy")}
        </Button>
        <Button
          component="a"
          href={address}
          target="_blank"
          rel="noopener"
          size="xs"
          variant="default"
          className="pointer-coarse:h-10"
          leftSection={<ExternalLink size={14} />}
          aria-label={named(tr("share.open"))}
        >
          {tr("share.open")}
        </Button>
        <Button
          size="xs"
          variant="default"
          className="pointer-coarse:h-10"
          leftSection={<SlidersHorizontal size={14} />}
          aria-label={named(tr("links.change"))}
          onClick={() => share({ profileId: profileDataId })}
        >
          {tr("links.change")}
        </Button>
        <ActionIcon
          size={30}
          variant="subtle"
          color="red"
          className="pointer-coarse:size-10"
          aria-label={named(tr("share.delete"))}
          onClick={askToRemove}
        >
          <Trash2 size={14} />
        </ActionIcon>
      </Group>
    </li>
  );
}
