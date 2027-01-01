import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button, Paper, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { VacanciesService } from "@repo/api-client";
import { LoadFailed } from "../components/load-failed";
import { PageLoader } from "../components/page-loader";
import { useCompany } from "../features/company/use-company";
import { OpenPick } from "../features/experience/open-pick";
import { useInfiniteList } from "../features/lists/infinite-list";
import { ListSearch, useListSearch } from "../features/lists/list-search";
import { LoadMore } from "../features/lists/load-more";
import { usePageTitle } from "../features/page-title/use-page-title";
import { statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";
import { useHasSkills } from "../features/skills/use-has-skills";
import { useTailoringEnabled } from "../features/tailoring/use-tailoring-enabled";
import { ChooseProfile } from "../features/vacancies/choose-profile";
import { forVacancy, type Vacancy } from "../features/vacancies/model";
import { VacancyRow } from "../features/vacancies/vacancy-row";
import { PICK_ROUTE } from "../features/waiting-results/model/results";

type Action = "tailor" | "letter";

/** The vacancies the user had edits or letters made for. They come here by themselves. */
export function VacanciesPage() {
  const { tr } = useProfileT();
  usePageTitle(tr("vacancies.title"));
  const navigate = useNavigate();
  const { mayEdit } = useCompany();
  const enabled = useTailoringEnabled();
  const hasHistory = useHasSkills();
  const search = useListSearch();
  const { query } = search;
  const { items, hasMore, loading, failed, loadMore, reload, update } = useInfiniteList<Vacancy>(
    ["vacancies", "list", query],
    (cursor, signal) => VacanciesService.vacanciesControllerPage(undefined, cursor, query || undefined, signal),
    { keepsShown: true },
  );
  /** What the user is choosing a profile for; it stays while the window closes. */
  const [asked, setAsked] = useState<{ vacancyId: string; action: Action }>();
  const [choosing, setChoosing] = useState(false);

  const choose = (vacancyId: string, action: Action) => {
    setAsked({ vacancyId, action });
    setChoosing(true);
  };

  const remove = async (id: string) => {
    try {
      await VacanciesService.vacanciesControllerRemove(id);
    } catch (error) {
      // Deleted on another device
      if (statusOf(error) !== 404) {
        notifications.show({ color: "red", message: tr("vacancies.deleteFailed") });
        return;
      }
    }
    update((shown) => shown.filter((vacancy) => vacancy.id !== id));
  };
  const askToRemove = (id: string) =>
    modals.openConfirmModal({
      title: tr("vacancies.deleteTitle"),
      children: <Text size="sm">{tr("vacancies.deleteText")}</Text>,
      labels: { confirm: tr("vacancies.delete"), cancel: tr("profiles.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => void remove(id),
    });

  return (
    <Stack gap="lg" maw={900}>
      <div>
        <Title order={1} size="h2">
          {tr("vacancies.title")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("vacancies.description")}
        </Text>
      </div>
      <OpenPick />
      <ListSearch label={tr("vacancies.search")} search={search} list={{ items, hasMore }} />
      {!items ? (
        failed ? <LoadFailed title={tr("vacancies.loadFailed")} onRetry={reload} /> : <PageLoader />
      ) : items.length === 0 && query ? (
        <Text c="dimmed" role="status">
          {tr("vacancies.nothing")}
        </Text>
      ) : items.length === 0 && !hasMore ? (
        <Paper withBorder radius="lg" p="xl">
          <Stack align="center" gap="md">
            <Text ta="center">{tr("vacancies.empty")}</Text>
            <Button component={Link} to="/profiles">
              {tr("resumeEditor.toProfiles")}
            </Button>
          </Stack>
        </Paper>
      ) : (
        <>
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {items.map((vacancy) => (
              <VacancyRow
                key={vacancy.id}
                vacancy={vacancy}
                onTailor={enabled ? () => choose(vacancy.id, "tailor") : undefined}
                onLetter={enabled && mayEdit ? () => choose(vacancy.id, "letter") : undefined}
                onPick={enabled && hasHistory ? () => navigate(PICK_ROUTE, { state: forVacancy(vacancy.id) }) : undefined}
                onDelete={() => askToRemove(vacancy.id)}
              />
            ))}
          </ul>
          <LoadMore hasMore={hasMore} loading={loading} failed={failed} onLoadMore={loadMore} />
        </>
      )}
      <ChooseProfile
        title={tr(asked?.action === "letter" ? "vacancies.chooseForLetter" : "vacancies.chooseToTailor")}
        opened={choosing}
        onClose={() => setChoosing(false)}
        onChoose={(profileId) =>
          asked && navigate(`/profiles/${profileId}/${asked.action}`, { state: forVacancy(asked.vacancyId) })
        }
      />
    </Stack>
  );
}
