import { Anchor, Card, SimpleGrid, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import { ProfileDataService } from "@repo/api-client";
import { LoadFailed } from "../../components/load-failed";
import { firstFew, useInfiniteList } from "../lists/infinite-list";
import { LoadMore } from "../lists/load-more";
import { useProfileT } from "../profile-data/i18n";
import type { ProfileDataSummary } from "../profile-data/model/types";
import { reviewPath } from "./revision-notice";

/** Profiles whose employees propose changes, for a manager to decide on. Among all profiles they would be hard to find. */
export function RevisedSection() {
  const { tr } = useProfileT();
  const { items, hasMore, loading, failed, loadMore, reload } = useInfiniteList<ProfileDataSummary>(
    ["profiles", { hasRevision: true }],
    (cursor, signal) =>
      ProfileDataService.profileDataControllerFindPage(
        firstFew(cursor), cursor, undefined, undefined, undefined, undefined, "true", undefined, signal,
      ),
  );

  if (failed && !items) return <LoadFailed title={tr("company.revision.loadFailed")} onRetry={reload} />;
  if (!items?.length) return null;
  return (
    <section>
      <Title order={2} size="h4" mb="sm">
        {tr("company.revision.listTitle")}
      </Title>
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        {items.map(({ id, title, project, employee }) => (
          <Card key={id} withBorder radius="lg" padding="md" className="wrap-anywhere">
            <Anchor component={Link} to={reviewPath(id)} fw={600}>
              {[employee?.fullName, title].filter(Boolean).join(" · ")}
            </Anchor>
            {project && (
              <Text size="sm" c="dimmed">
                {project}
              </Text>
            )}
          </Card>
        ))}
      </SimpleGrid>
      <LoadMore hasMore={hasMore} loading={loading} failed={failed} onLoadMore={loadMore} byHand />
    </section>
  );
}
