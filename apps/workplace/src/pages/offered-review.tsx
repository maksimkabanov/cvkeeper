import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Alert, Anchor, Button, Group, Stack, Text, Textarea, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { ProfileDataService, ProfileDraftsService } from "@repo/api-client";
import { LoadFailed } from "../components/load-failed";
import { PageLoader } from "../components/page-loader";
import type { OfferedProfile } from "../features/company/offered-profiles";
import { ReviewPanes } from "../features/company/review-panes";
import { diffRevision } from "../features/company/revision-diff";
import { useReviewHold } from "../features/company/use-review-hold";
import { useNameLimit } from "../features/name-limit/name-limit-context";
import { usePageTitle } from "../features/page-title/use-page-title";
import { usePlanOffer } from "../features/plans/offer-context";
import { nameLimitOf, profileLimitOf, statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";
import type { ProfileData } from "../features/profile-data/model/types";
import { Modal } from "../features/windows/windows";

const COMMENT_MAX_LENGTH = 1000;

/** With the profile it started as a copy of. */
type Loaded = { offered: OfferedProfile; original?: ProfileData };

/** Another one is another page. */
export function OfferedReviewPage() {
  const { id = "" } = useParams();
  return <OfferedReview key={id} id={id} />;
}

/** A new profile an employee offers, for a manager who makes it one of the company or gives it back. */
function OfferedReview({ id }: { id: string }) {
  const { tr } = useProfileT();
  usePageTitle(tr("company.offered.review.title"));
  const navigate = useNavigate();
  const { offerPlans } = usePlanOffer();
  const { tellNameLimit } = useNameLimit();
  const [refusing, setRefusing] = useState(false);
  const [comment, setComment] = useState("");

  const { data, error, refetch } = useQuery({
    queryKey: ["company", "offered-review", id],
    queryFn: async (): Promise<Loaded> => {
      const offered = await ProfileDraftsService.profileDraftsControllerFind(id);
      const { basedOnId } = offered;
      // Without it the resume is shown alone
      const original = basedOnId
        ? await ProfileDataService.profileDataControllerFindOne(basedOnId).catch(() => undefined)
        : undefined;
      return { offered, original };
    },
    // The manager decides about the version on the screen: it changes only with a notice
    gcTime: 0,
    refetchOnReconnect: false,
  });
  const offered = data?.offered;
  const original = data?.original;
  const loadError = error && (statusOf(error) === 404 ? "decided" : "failed");

  const sections = useMemo(
    () => (offered && original ? diffRevision(original.content, offered.content) : undefined),
    [offered, original],
  );
  const empty = useMemo(() => offered && diffRevision({}, offered.content).length === 0, [offered]);

  useReviewHold(offered?.updatedAt, {
    start: (updatedAt) => ProfileDraftsService.profileDraftsControllerStartReview(id, { updatedAt }),
    stop: () => ProfileDraftsService.profileDraftsControllerStopReview(id),
    onOutdated: () => {
      void refetch();
      notifications.show({ color: "yellow", message: tr("company.offered.review.changed") });
    },
  });

  const deciding = useMutation({
    mutationFn: ({ decision, updatedAt }: { decision: "ACCEPTED" | "REJECTED"; updatedAt: string }) =>
      ProfileDraftsService.profileDraftsControllerDecide(id, {
        decision,
        updatedAt,
        ...(decision === "REJECTED" && { comment: comment.trim() }),
      }),
    onSuccess: ({ profileId }, { decision }) => {
      const done = decision === "ACCEPTED" ? "accepted" : "refused";
      notifications.show({ color: "green", message: tr(`company.offered.review.${done}`) });
      navigate(profileId ? `/profiles/${profileId}` : "/profiles");
    },
    onError: async (error) => {
      const profiles = profileLimitOf(error);
      const names = nameLimitOf(error);
      if (profiles !== undefined) offerPlans("PROFILES", tr("profiles.limitReached", { limit: profiles }));
      else if (names !== undefined) tellNameLimit(names, "save");
      else if (statusOf(error) === 409) {
        setRefusing(false);
        await refetch();
        notifications.show({ color: "yellow", message: tr("company.offered.review.changed") });
      } else notifications.show({ color: "red", message: tr("profiles.errorGeneric") });
    },
  });
  // Until another page opens
  const busy = deciding.isPending || deciding.isSuccess ? deciding.variables.decision : undefined;
  const decide = (decision: "ACCEPTED" | "REJECTED") =>
    offered && deciding.mutate({ decision, updatedAt: offered.updatedAt });

  const body = () => {
    if (loadError === "decided") return <Alert color="gray" title={tr("company.offered.review.nothing")} />;
    if (loadError) {
      return (
        <LoadFailed title={tr("company.offered.loadFailed")} onRetry={() => void refetch()} />
      );
    }
    if (!offered) {
      return (
        <PageLoader />
      );
    }
    return (
      <>
        {original && <Text size="sm">{tr("company.reviewing.comparedWith", { title: original.title })}</Text>}
        {empty ? (
          <Text>{tr("company.offered.review.empty")}</Text>
        ) : (
          <ReviewPanes content={offered.content} sections={sections} />
        )}
        {/* Room on the right for the feedback button */}
        <div className="sticky bottom-0 border-t border-border/60 bg-background py-3 pr-12">
          <Group gap="xs">
            <Button onClick={() => decide("ACCEPTED")} loading={busy === "ACCEPTED"} disabled={busy !== undefined}>
              {tr("company.offered.review.accept")}
            </Button>
            <Button variant="default" onClick={() => setRefusing(true)} disabled={busy !== undefined}>
              {tr("company.offered.review.refuse")}
            </Button>
          </Group>
        </div>
      </>
    );
  };

  return (
    <Stack gap="lg" maw={1400}>
      <Modal opened={refusing} onClose={() => setRefusing(false)} title={tr("company.offered.review.refuseTitle")}>
        <Stack gap="md">
          <Textarea
            data-autofocus
            label={tr("company.offered.review.comment")}
            description={tr("company.offered.review.commentHint")}
            value={comment}
            onChange={(event) => setComment(event.currentTarget.value)}
            maxLength={COMMENT_MAX_LENGTH}
            autosize
            minRows={3}
            maxRows={10}
          />
          <Group justify="flex-end" gap="xs">
            <Button variant="default" onClick={() => setRefusing(false)} disabled={busy !== undefined}>
              {tr("company.cancel")}
            </Button>
            <Button onClick={() => decide("REJECTED")} loading={busy === "REJECTED"}>
              {tr("company.offered.review.refuse")}
            </Button>
          </Group>
        </Stack>
      </Modal>
      <div>
        <Anchor component={Link} to="/profiles" size="sm" c="dimmed">
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {tr("profileEditor.back")}
          </span>
        </Anchor>
        <Title order={1} size="h2" mt="xs">
          {tr("company.offered.review.title")}
        </Title>
        {offered && !loadError && (
          <Text mt={4} className="wrap-anywhere">
            {[offered.employee.fullName, offered.title, offered.project].filter(Boolean).join(" · ")}
          </Text>
        )}
        <Text c="dimmed" mt={4}>
          {tr("company.offered.review.description")} {tr("company.reviewing.held")}
        </Text>
      </div>
      {body()}
    </Stack>
  );
}
