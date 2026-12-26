import { useEffect, useMemo, useRef } from "react";
import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@repo/ui/lib/utils";
import { TAILOR_MANY_ROUTE } from "../company/tailoring/route";
import { UPLOADS_ROUTE } from "../company/uploads/route";
import { useCompany } from "../company/use-company";
import { useProfileT } from "../profile-data/i18n";
import { endedOf, linesOf, type Line } from "./model/results";
import { useWaitingResults } from "./waiting-results-context";

const ICONS = { active: LoaderCircle, ready: CircleCheck, failed: CircleAlert } as const;

/** The way back to what the user was promised to find later, on every page but its own. Tells when it is there. */
export function WaitingResults() {
  const { tr } = useProfileT();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { manages } = useCompany();
  const { results } = useWaitingResults();
  const lines = useMemo(
    () => results && linesOf(results, { uploads: UPLOADS_ROUTE, tailorMany: manages ? TAILOR_MANY_ROUTE : undefined }),
    [results, manages],
  );
  const textOf = ({ kind, state, name = "", count = 0 }: Line) => tr(`waitingResults.${kind}.${state}`, { name, count });

  const tell = (line: Line) => {
    const id = `waiting-${line.key}`;
    const open = () => {
      notifications.hide(id);
      navigate(line.to, { state: line.opens });
    };
    notifications.show({
      id,
      color: line.state === "ready" ? "green" : "yellow",
      autoClose: 15_000,
      message: (
        <Group justify="space-between" gap="xs" wrap="nowrap">
          <Text size="sm" className="wrap-anywhere">
            {textOf(line)}
          </Text>
          <Button size="xs" variant="default" onClick={open} className="shrink-0">
            {tr("waitingResults.open")}
          </Button>
        </Group>
      ),
    });
  };

  const before = useRef<Line[]>([]);
  const onLines = useRef<(lines: Line[]) => void>(() => {});
  useEffect(() => {
    onLines.current = (now) => {
      endedOf(before.current, now, pathname).forEach(tell);
      before.current = now;
    };
  });
  useEffect(() => {
    if (lines) onLines.current(lines);
  }, [lines]);

  const shown = lines?.filter(({ to }) => to !== pathname) ?? [];
  if (shown.length === 0) return null;
  return (
    <ul className="space-y-1 px-2 pb-2 md:pt-2" aria-label={tr("waitingResults.label")}>
      {shown.map((line) => {
        const Icon = ICONS[line.state];
        return (
          <li key={line.key}>
            <Link
              to={line.to}
              state={line.opens}
              className={cn(
                "flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm transition-colors hover:bg-muted",
                line.state === "active" ? "text-muted-foreground" : "bg-background font-medium text-foreground",
              )}
            >
              <Icon aria-hidden className={cn("size-4 shrink-0", line.state === "active" && "motion-safe:animate-spin")} />
              <span className="line-clamp-2 min-w-0 wrap-anywhere">{textOf(line)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
