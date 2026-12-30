import { useEffect, useRef } from "react";
import { Button, Center, Loader, Text } from "@mantine/core";
import { useProfileT } from "../profile-data/i18n";

/**
 * The end of an infinite list: asks for the next page when it scrolls into
 * view (a little before, so the user rarely waits), shows progress, and keeps
 * a button for when the observer does not fire (or a page failed).
 */
export function LoadMore({
  hasMore,
  loading,
  failed,
  onLoadMore,
  byHand = false,
}: {
  hasMore: boolean;
  loading: boolean;
  failed: boolean;
  onLoadMore: () => void;
  /** Only the button loads more: something else goes on below the list. */
  byHand?: boolean;
}) {
  const { tr } = useProfileT();
  const marker = useRef<HTMLDivElement>(null);
  const automatic = !byHand && hasMore && !loading && !failed;

  useEffect(() => {
    const node = marker.current;
    if (!node || !automatic || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onLoadMore();
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [automatic, onLoadMore]);

  if (!hasMore && !failed) return null;

  return (
    <Center ref={marker} py="md" style={{ flexDirection: "column", gap: 8 }}>
      {loading ? (
        <Loader size="sm" />
      ) : failed ? (
        <>
          <Text size="sm" c="red">
            {tr("lists.loadMoreFailed")}
          </Text>
          <Button size="xs" variant="light" color="red" onClick={onLoadMore}>
            {tr("lists.retry")}
          </Button>
        </>
      ) : (
        <Button size="xs" variant="subtle" onClick={onLoadMore}>
          {tr("lists.loadMore")}
        </Button>
      )}
    </Center>
  );
}
