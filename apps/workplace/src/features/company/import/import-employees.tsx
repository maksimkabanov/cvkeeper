import { memo, useCallback, useMemo, useState, type DragEvent } from "react";
import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  MultiSelect,
  Select,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { ArrowLeft, Upload } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { EmployeesService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { PageLoader } from "../../../components/page-loader";
import { PickFile } from "../../../components/pick-file";
import { usePageTitle } from "../../page-title/use-page-title";
import { usePlanOffer } from "../../plans/offer-context";
import { limitReachedOf, statusOf } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { useEmployeeAccounts } from "../employee-accounts";
import { newInvitees } from "../invitations";
import { InviteResult } from "../invite-result";
import { useEmployeesChanged } from "../employee-queries";
import { useAlike } from "../use-alike";
import { useInviting } from "../use-inviting";
import { decodeText, isWorkbook, parseCsv } from "./csv";
import { canAdd, chosenOf, columnsOf, isNamed, peopleOf, type Columns, type Person, type Ticks } from "./people";

const FILE_MAX_BYTES = 1024 * 1024;
/** More than any company may have, and few enough to show. */
const ROWS_MAX = 1000;

type Table = { fileName: string; rows: string[][] };

/** Adds employees from a CSV file. The file is read in the browser; the server compares its names and emails and keeps only the chosen ones. */
export function ImportEmployees() {
  const { tr } = useProfileT();
  usePageTitle(tr("company.import.title"));
  const { of: accountOf, idsOf, owns, loading: accountsLoading } = useEmployeeAccounts();
  const employeesChanged = useEmployeesChanged();
  const { offerPlans } = usePlanOffer();
  const navigate = useNavigate();
  const [table, setTable] = useState<Table>();
  const [columns, setColumns] = useState<Columns>({ name: [], email: undefined, header: false });
  const [ticks, setTicks] = useState<Ticks>({});
  const [problem, setProblem] = useState<string>();
  const [inviteToo, setInviteToo] = useState(false);
  const { progress, report, invite } = useInviting();
  const [dragged, setDragged] = useState(false);

  const named = useMemo(
    () =>
      table &&
      peopleOf(table.rows, columns, [])
        .filter(isNamed)
        .map(({ fullName, email }) => ({ name: fullName, email })),
    [table, columns],
  );
  // The email may be only in the invitation, which the comparison does not know
  const invited = useMemo(() => idsOf(named?.map(({ email }) => email) ?? []), [idsOf, named]);
  const { employees, room, failed, retry, isCompared, isAnswered, latest } = useAlike(named, invited);
  const people = useMemo(() => {
    // Somebody not compared yet would look new
    if (!table || !employees || accountsLoading) return undefined;
    if (!named?.every(isCompared) || !invited.every(isAnswered)) return undefined;
    const known = employees.map((one) => ({ ...one, email: one.email ?? accountOf(one)?.email ?? null }));
    return peopleOf(table.rows, columns, known);
  }, [table, columns, named, invited, employees, accountsLoading, isCompared, isAnswered, accountOf]);
  const { chosen, over } = useMemo(() => chosenOf(people ?? [], ticks, room), [people, ticks, room]);
  const emails = chosen.flatMap(({ email }) => (email ? [email] : []));
  const chosenRows = new Set(chosen.map(({ row }) => row));

  const read = async (file: File) => {
    setProblem(undefined);
    setTable(undefined);
    if (file.size > FILE_MAX_BYTES && !/\.xlsx?$/i.test(file.name)) return setProblem(tr("company.import.tooLong", { max: ROWS_MAX }));
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (isWorkbook(bytes)) return setProblem(tr("company.import.workbook"));
      const rows = parseCsv(decodeText(bytes));
      if (rows.length === 0) return setProblem(tr("company.import.empty"));
      if (rows.length > ROWS_MAX) return setProblem(tr("company.import.tooLong", { max: ROWS_MAX }));
      setColumns(columnsOf(rows));
      setTicks({});
      setTable({ fileName: file.name, rows });
    } catch {
      setProblem(tr("company.import.unread"));
    }
  };

  /** Other columns make other people of the rows. */
  const change = (part: Partial<Columns>) => {
    setColumns((current) => ({ ...current, ...part }));
    setTicks({});
  };
  const onTick = useCallback((row: number, ticked: boolean) => setTicks((all) => ({ ...all, [row]: ticked })), []);

  const adding = useMutation({
    mutationFn: () =>
      EmployeesService.employeesControllerAddMany({
        employees: chosen.map(({ fullName, email }) => ({ fullName, email: email || null })),
      }),
    onMutate: () => setProblem(undefined),
    onSuccess: async ({ added }) => {
      const before = employees ?? [];
      const now = inviteToo && emails.length > 0 ? await latest() : undefined;
      void employeesChanged();
      notifications.show({ color: "green", message: tr("company.import.done", { count: added }) });
      if (!inviteToo || emails.length === 0) return navigate("/employees");
      // Without the list nobody's id is known: the list has a button to invite them
      if (!now) {
        notifications.show({ color: "yellow", message: tr("company.import.notInvited") });
        return navigate("/employees");
      }
      await invite(newInvitees(before, now.items, emails));
    },
    onError: async (error) => {
      const limit = limitReachedOf(error, "employees");
      if (limit !== undefined) offerPlans("EMPLOYEES", tr("company.employees.limitReached", { limit }));
      else setProblem(tr(statusOf(error) === 400 ? "company.import.refused" : "company.import.failed"));
      // Another manager may have added some of them, or the answer got lost: the list shows who is there now
      await employeesChanged();
    },
  });
  const busy = adding.isPending || adding.isSuccess;
  const add = () => {
    if (!busy && chosen.length > 0) adding.mutate();
  };

  const drop = {
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      setDragged(true);
    },
    onDragLeave: () => setDragged(false),
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      setDragged(false);
      const [file] = event.dataTransfer.files;
      if (file && !busy) void read(file);
    },
  };

  const width = Math.max(0, ...(table?.rows.map((row) => row.length) ?? []));
  const options = Array.from({ length: width }, (_, index) => {
    const heading = columns.header ? table?.rows[0]?.[index] : undefined;
    const number = tr("company.import.column", { number: index + 1 });
    return { value: String(index), label: heading ? `${heading} (${number})` : number };
  });

  return (
    <Stack gap="lg" maw={800}>
      <div>
        <Anchor component={Link} to="/employees" size="sm" c="dimmed">
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {tr("company.employees.title")}
          </span>
        </Anchor>
        <Title order={1} size="h2" mt="xs">
          {tr("company.import.title")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("company.import.description")}
        </Text>
      </div>

      {progress || report ? (
        <Card withBorder radius="lg" padding="lg">
          <Stack gap="md" align="flex-start">
            <InviteResult progress={progress} report={report} />
            {report && (
              <Button component={Link} to="/employees">
                {tr("company.import.toList")}
              </Button>
            )}
          </Stack>
        </Card>
      ) : (
        <>
          <Card withBorder radius="lg" padding="lg" className={dragged ? "border-dashed bg-muted" : "border-dashed"} {...drop}>
            <Stack gap="sm" align="flex-start">
              <PickFile accept=".csv,.tsv,.txt,text/csv" onPick={(file) => void read(file)}>
                {(props) => (
                  <Button
                    {...props}
                    variant={table ? "default" : "filled"}
                    disabled={busy}
                    leftSection={<Upload size={16} />}
                    className="max-md:w-full"
                  >
                    {tr(table ? "company.import.another" : "company.import.choose")}
                  </Button>
                )}
              </PickFile>
              <Text size="sm" className="wrap-anywhere">
                {table ? table.fileName : tr("company.import.hint")}
              </Text>
            </Stack>
          </Card>
          {problem && (
            <Alert color="yellow" role="alert">
              {problem}
            </Alert>
          )}

          {table && (
            <>
              <Stack gap="sm">
                <div className="grid gap-4 md:grid-cols-2">
                  <MultiSelect
                    label={tr("company.import.nameColumn")}
                    description={tr("company.import.nameColumnHint")}
                    data={options}
                    value={columns.name.map(String)}
                    onChange={(value) => change({ name: value.map(Number) })}
                    disabled={busy}
                  />
                  <Select
                    label={tr("company.import.emailColumn")}
                    description={tr("company.import.emailColumnHint")}
                    data={options}
                    clearable
                    value={columns.email === undefined ? null : String(columns.email)}
                    onChange={(value) => change({ email: value === null ? undefined : Number(value) })}
                    disabled={busy}
                  />
                </div>
                <Checkbox
                  label={tr("company.import.header")}
                  checked={columns.header}
                  onChange={(event) => change({ header: event.currentTarget.checked })}
                  disabled={busy}
                />
              </Stack>

              {failed && !people ? (
                <LoadFailed title={tr("company.employees.loadFailed")} onRetry={retry} />
              ) : !people ? (
                <PageLoader />
              ) : (
              <Stack gap="sm" component="section">
                <Group justify="space-between" align="flex-end">
                  <div>
                    <Title order={2} size="h4">
                      {tr("company.import.found", { count: people.length })}
                    </Title>
                    <Text size="sm" c="dimmed">
                      {tr("company.import.room", { count: room })}
                    </Text>
                  </div>
                  <Button loading={busy} disabled={chosen.length === 0} onClick={() => add()} className="max-md:w-full">
                    {tr("company.import.add", { count: chosen.length })}
                  </Button>
                </Group>
                {owns && (
                  <Checkbox
                    label={tr("company.import.invite", { count: emails.length })}
                    description={tr("company.import.inviteHint")}
                    checked={inviteToo && emails.length > 0}
                    onChange={(event) => setInviteToo(event.currentTarget.checked)}
                    disabled={busy || emails.length === 0}
                  />
                )}
                {over.size > 0 && (
                  <Alert color="yellow">
                    <Group justify="space-between" gap="sm">
                      <Text size="sm">{tr("company.import.over", { count: over.size })}</Text>
                      <Button size="xs" variant="default" onClick={() => offerPlans("EMPLOYEES")}>
                        {tr("company.import.plans")}
                      </Button>
                    </Group>
                  </Alert>
                )}
                {people.length === 0 ? (
                  <Text role="status">{tr("company.import.nobody")}</Text>
                ) : (
                  <Card withBorder radius="lg" padding={0} component="ul" className="divide-y divide-border">
                    {people.map((person) => (
                      <PersonRow
                        key={person.row}
                        person={person}
                        chosen={chosenRows.has(person.row)}
                        over={over.has(person.row)}
                        disabled={busy}
                        onTick={onTick}
                      />
                    ))}
                  </Card>
                )}
              </Stack>
              )}
            </>
          )}
        </>
      )}
    </Stack>
  );
}

const COLORS = { new: "green", known: "gray", similar: "yellow", noName: "red", wrongEmail: "red" } as const;

const PersonRow = memo(function PersonRow({
  person,
  chosen,
  over,
  disabled,
  onTick,
}: {
  person: Person;
  chosen: boolean;
  /** Wanted, but the plan has no room. */
  over: boolean;
  disabled: boolean;
  onTick: (row: number, ticked: boolean) => void;
}) {
  const { tr } = useProfileT();
  const { row, fullName, email, state, like } = person;
  return (
    <li className="px-4 py-3">
      <Checkbox
        checked={chosen}
        // One without room can be left out only by taking somebody else out
        disabled={disabled || over || !canAdd(person)}
        onChange={(event) => onTick(row, event.currentTarget.checked)}
        styles={{ body: { alignItems: "center" }, labelWrapper: { minWidth: 0, flex: 1 } }}
        label={
          <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="min-w-0 wrap-anywhere">
              <Text component="span" fw={600} display="block">
                {fullName || tr("company.import.row", { number: row })}
              </Text>
              {email && (
                <Text component="span" size="sm" c="dimmed" display="block">
                  {email}
                </Text>
              )}
              {like && (
                <Text component="span" size="sm" c={state === "known" ? "dimmed" : undefined} display="block">
                  {tr(`company.import.like.${state}`, { name: like })}
                </Text>
              )}
            </span>
            <Badge component="span" variant="light" color={over ? "yellow" : COLORS[state]} tt="none" className="text-foreground">
              {tr(over ? "company.import.state.over" : `company.import.state.${state}`)}
            </Badge>
          </span>
        }
      />
    </li>
  );
});
