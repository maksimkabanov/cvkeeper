import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Alert, Button, Center, Loader, SegmentedControl, Stack, Table, Text, Title } from "@mantine/core";
import { AdminService } from "@repo/api-client";
import { useAdminT } from "../features/admin/i18n";
import { usePageTitle } from "../features/page-title/use-page-title";
import { statusOf } from "../features/profile-data/api";

type Period = "day" | "week";
type Steps = Awaited<ReturnType<typeof AdminService.adminControllerStepsPage>>;
type Row = Steps["rows"][number];

const BEFORE_SIGN_UP = ["visits", "signUpForms", "accounts"] as const;
const AFTER_SIGN_UP = ["confirmed", "profiles", "imports", "prints", "returned"] as const;

/** Sources whose names are the same in every language; the others have a text. */
const SITE_NAMES: Record<string, string> = {
  linkedin: "LinkedIn",
  google: "Google",
  facebook: "Facebook",
  instagram: "Instagram",
  x: "X",
  reddit: "Reddit",
  telegram: "Telegram",
  whatsapp: "WhatsApp",
  youtube: "YouTube",
  github: "GitHub",
};

/** How far people get, for an admin only (see `AdminUsersPage`). */
export default function AdminStepsPage() {
  const { tr, locale } = useAdminT();
  usePageTitle(tr("admin.steps.title"));
  const [by, setBy] = useState<Period>("week");
  /** With the period it is for: an older request may answer late. */
  const [loaded, setLoaded] = useState<{ by: Period; steps: Steps }>();
  const [failure, setFailure] = useState<"forbidden" | "failed">();

  const load = useCallback(
    (isCurrent: () => boolean) => {
      setFailure(undefined);
      AdminService.adminControllerStepsPage(by).then(
        (steps) => {
          if (isCurrent()) setLoaded({ by, steps });
        },
        (error: unknown) => {
          if (isCurrent()) setFailure(statusOf(error) === 403 ? "forbidden" : "failed");
        },
      );
    },
    [by],
  );
  useEffect(() => {
    let current = true;
    load(() => current);
    return () => {
      current = false;
    };
  }, [load]);

  if (failure === "forbidden") return <Navigate to="/profiles" replace />;

  const steps = loaded?.by === by ? loaded.steps : undefined;
  const numbers = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const shown = (value: number | null) => (value === null ? "—" : numbers.format(value));
  const share = (row: Row, value: number | null) =>
    value === null || row.accounts === 0 ? "" : ` (${percent.format(value / row.accounts)})`;

  return (
    <Stack gap="lg" maw={1100}>
      <Stack gap={4}>
        <Title order={1} size="h2">{tr("admin.steps.title")}</Title>
        <Text c="dimmed">{tr("admin.steps.visitsNote")}</Text>
        <Text c="dimmed">{tr("admin.steps.accountsNote")}</Text>
      </Stack>

      <SegmentedControl
        value={by}
        onChange={(value) => setBy(value as Period)}
        data={[
          { value: "week", label: tr("admin.steps.byWeek") },
          { value: "day", label: tr("admin.steps.byDay") },
        ]}
        aria-label={tr("admin.steps.period")}
        w="fit-content"
      />

      {failure ? (
        <Alert color="red" title={tr("admin.steps.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={() => load(() => true)}>
            {tr("lists.retry")}
          </Button>
        </Alert>
      ) : !steps ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : (
        <>
          <Table.ScrollContainer minWidth={900}>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{tr(`admin.steps.${by === "day" ? "day" : "weekFrom"}`)}</Table.Th>
                  {[...BEFORE_SIGN_UP, ...AFTER_SIGN_UP].map((step) => (
                    <Table.Th key={step} ta="right">{tr(`admin.steps.columns.${step}`)}</Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {steps.rows.map((row) => (
                  <Table.Tr key={row.from}>
                    <Table.Td className="whitespace-nowrap">{date.format(new Date(row.from))}</Table.Td>
                    {BEFORE_SIGN_UP.map((step) => (
                      <Table.Td key={step} ta="right">{shown(row[step])}</Table.Td>
                    ))}
                    {AFTER_SIGN_UP.map((step) => (
                      <Table.Td key={step} ta="right" className="whitespace-nowrap">
                        {shown(row[step])}
                        {share(row, row[step])}
                      </Table.Td>
                    ))}
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>

          <Stack gap="xs">
            <Title order={2} size="h4">{tr("admin.steps.sourcesTitle")}</Title>
            {steps.sources.length === 0 ? (
              <Text c="dimmed">{tr("admin.steps.noVisits")}</Text>
            ) : (
              <Table w="fit-content">
                <Table.Tbody>
                  {steps.sources.map(({ source, visits }) => (
                    <Table.Tr key={source}>
                      <Table.Th scope="row" fw={400}>
                        {SITE_NAMES[source] ?? tr(`admin.steps.sources.${source}`)}
                      </Table.Th>
                      <Table.Td ta="right">{numbers.format(visits)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Stack>
        </>
      )}
    </Stack>
  );
}
