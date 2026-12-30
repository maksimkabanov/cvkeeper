import { Link, useNavigate, useParams } from "react-router";
import { Alert, Anchor, Button, Group, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { ProfileDataService, RevisionsService } from "@repo/api-client";
import { PageLoader } from "../components/page-loader";
import { ReviewPanes } from "../features/company/review-panes";
import { diffRevision, type SectionDiff } from "../features/company/revision-diff";
import { useCompany } from "../features/company/use-company";
import { useReviewHold } from "../features/company/use-review-hold";
import { usePageTitle } from "../features/page-title/use-page-title";
import { preferenceOf } from "../features/preferences/preferences";
import { statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";
import type { ProfileData } from "../features/profile-data/model/types";
import { openLinksOf } from "../features/resume-links/api";
import { useResumeLinks } from "../features/resume-links/links-context";

type Revision = NonNullable<Awaited<ReturnType<typeof RevisionsService.revisionsControllerFind>>["revision"]>;
type Decision = Parameters<typeof RevisionsService.revisionsControllerDecide>[1]["decision"];
type Loaded = { profile: ProfileData; revision: Revision | null; sections: SectionDiff[]; companyChanged: boolean };

/** Another profile is another page. */
export function ProfileReviewPage() {
  const { id = "" } = useParams();
  return <ProfileReview key={id} id={id} />;
}

/** What an employee proposes to change, for a manager who accepts all of it or keeps the version of the company. */
function ProfileReview({ id }: { id: string }) {
  const { tr } = useProfileT();
  usePageTitle(tr("company.revision.title"));
  const navigate = useNavigate();
  const { employees } = useCompany();
  const { latestLinks } = useResumeLinks();

  const { data: loaded, error, refetch } = useQuery({
    queryKey: ["company", "review", id],
    queryFn: async (): Promise<Loaded> => {
      const [profile, { revision }] = await Promise.all([
        ProfileDataService.profileDataControllerFindOne(id),
        RevisionsService.revisionsControllerFind(id),
      ]);
      const companyChanged = revision !== null && revision.baseUpdatedAt !== profile.updatedAt;
      const base = companyChanged ? (revision.base ?? undefined) : undefined;
      const sections = revision ? diffRevision(profile.content, revision.content, base) : [];
      return { profile, revision, sections, companyChanged };
    },
    // The manager decides about the versions on the screen: they change only with a notice
    gcTime: 0,
    refetchOnReconnect: false,
  });
  const loadError = error && (statusOf(error) === 404 ? "notFound" : "failed");

  useReviewHold(loaded?.revision?.updatedAt, {
    start: (updatedAt) => RevisionsService.revisionsControllerStartReview(id, { updatedAt }),
    stop: () => RevisionsService.revisionsControllerStopReview(id),
    onOutdated: () => {
      void refetch();
      notifications.show({ color: "yellow", message: tr("company.revision.changed") });
    },
  });

  const deciding = useMutation({
    mutationFn: ({ decision, revision, profile }: { decision: Decision; revision: Revision; profile: ProfileData }) =>
      RevisionsService.revisionsControllerDecide(id, {
        decision,
        revisionUpdatedAt: revision.updatedAt,
        profileUpdatedAt: profile.updatedAt,
      }),
    onSuccess: (_, { decision }) => {
      const done = decision === "ACCEPTED" ? "accepted" : "kept";
      notifications.show({ color: "green", message: tr(`company.revision.${done}`) });
      navigate("/profiles");
    },
    onError: async (error) => {
      if (statusOf(error) === 409) {
        // Another manager was faster, or one of the versions is not the one on the screen
        await refetch();
        notifications.show({ color: "yellow", message: tr("company.revision.changed") });
      } else {
        notifications.show({ color: "red", message: tr("profiles.errorGeneric") });
      }
    },
  });
  const checking = useMutation({ mutationFn: latestLinks });
  // Also after a decision, until another page opens
  const busy = checking.isPending
    ? "ACCEPTED"
    : deciding.isPending || deciding.isSuccess
      ? deciding.variables.decision
      : undefined;
  const send = (decision: Decision) =>
    loaded?.revision && deciding.mutate({ decision, revision: loaded.revision, profile: loaded.profile });

  /** Asks first when readers of a shared resume would see the change, or when changes of the company would be lost. */
  const accept = async () => {
    if (!loaded || busy) return;
    const undoes = loaded.sections.some(({ entries }) => entries.some((entry) => entry.undoes));
    let read = false;
    if (preferenceOf("warnAboutReaders")) {
      read = openLinksOf(await checking.mutateAsync(), id).length > 0;
    }
    if (!undoes && !read) return send("ACCEPTED");
    modals.openConfirmModal({
      title: tr("company.revision.acceptTitle"),
      children: (
        <Stack gap="sm">
          {undoes && <Text size="sm">{tr("company.revision.acceptUndoes")}</Text>}
          {read && <Text size="sm">{tr("company.revision.acceptReaders")}</Text>}
        </Stack>
      ),
      labels: { confirm: tr("company.revision.accept"), cancel: tr("company.cancel") },
      onConfirm: () => send("ACCEPTED"),
    });
  };

  const employee = employees?.items.find((item) => item.id === loaded?.profile.employeeId)?.fullName;

  const body = () => {
    if (loadError) {
      return (
        <Alert color={loadError === "notFound" ? "yellow" : "red"} title={tr(`profileEditor.${loadError}`)}>
          {loadError === "failed" && (
            <Button size="xs" variant="light" color="red" onClick={() => void refetch()}>
              {tr("profiles.retry")}
            </Button>
          )}
        </Alert>
      );
    }
    if (!loaded) {
      return (
        <PageLoader />
      );
    }
    if (!loaded.revision) {
      return (
        <Alert color="gray" title={tr("company.revision.nothing")}>
          <Button component={Link} to={`/profiles/${id}`} size="xs" variant="light">
            {tr("company.revision.openProfile")}
          </Button>
        </Alert>
      );
    }
    return (
      <>
        {loaded.companyChanged && <Alert color="yellow">{tr("company.revision.companyChanged")}</Alert>}
        <ReviewPanes content={loaded.revision.content} sections={loaded.sections} />
        {/* Room on the right for the feedback button */}
        <div className="sticky bottom-0 border-t border-border/60 bg-background py-3 pr-12">
          <Group gap="xs">
            <Button onClick={() => void accept()} loading={busy === "ACCEPTED"} disabled={busy !== undefined}>
              {tr("company.revision.accept")}
            </Button>
            <Button
              variant="default"
              onClick={() => send("REJECTED")}
              loading={busy === "REJECTED"}
              disabled={busy !== undefined}
            >
              {tr("company.revision.keep")}
            </Button>
          </Group>
        </div>
      </>
    );
  };

  return (
    <Stack gap="lg" maw={1400}>
      <div>
        <Anchor component={Link} to="/profiles" size="sm" c="dimmed">
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {tr("profileEditor.back")}
          </span>
        </Anchor>
        <Title order={1} size="h2" mt="xs">
          {tr("company.revision.title")}
        </Title>
        {loaded && (
          <Text mt={4} className="wrap-anywhere">
            {[employee, loaded.profile.title, loaded.profile.project].filter(Boolean).join(" · ")}
          </Text>
        )}
        <Text c="dimmed" mt={4}>
          {tr("company.revision.description")} {tr("company.reviewing.held")}
        </Text>
      </div>
      {body()}
    </Stack>
  );
}
