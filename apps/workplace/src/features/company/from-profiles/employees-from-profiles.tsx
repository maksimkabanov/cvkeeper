import { memo, useCallback, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { flushSync } from "react-dom";
import { Alert, Anchor, Button, Card, Checkbox, Group, Stack, Text, TextInput, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { ArrowLeft } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { EmployeesService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { PageLoader } from "../../../components/page-loader";
import { usePageTitle } from "../../page-title/use-page-title";
import { usePlanOffer } from "../../plans/offer-context";
import { limitReachedOf, statusOf } from "../../profile-data/api";
import { keepChoice } from "../../profile-data/components/use-profile-choice";
import { useProfileT } from "../../profile-data/i18n";
import { choicePath, chosenOf } from "../../profile-data/model/choice";
import { useUnsavedChanges } from "../../unsaved/use-unsaved-changes";
import { EmployeeSelect } from "../employee-select";
import { EMPLOYEE_EMAIL_MAX_LENGTH, EMPLOYEE_NAME_MAX_LENGTH } from "../employees";
import { useEmployeesChanged } from "../employee-queries";
import { useAlike } from "../use-alike";
import { byPerson, comparedOf, requestOf, rowsOf, type Edit, type Edits, type PersonRow, type Unassigned } from "./people";

const NOBODY_APART: ReadonlySet<string> = new Set();

/** Makes employees of the chosen profiles that have none. Everybody is shown before anything is saved. */
export function EmployeesFromProfiles() {
  const { tr } = useProfileT();
  usePageTitle(tr("company.fromProfiles.title"));
  const { state } = useLocation();
  const [profileIds] = useState(() => chosenOf(state));
  const employeesChanged = useEmployeesChanged();
  const { offerPlans } = usePlanOffer();
  const navigate = useNavigate();
  const { data: found, isError: failed, refetch } = useQuery({
    queryKey: ["company", "profiles-without-employee"],
    queryFn: (): Promise<Unassigned[]> => EmployeesService.employeesControllerProfilesWithout(),
    // The rows are edited here: never those of an earlier visit
    gcTime: 0,
  });
  const [edits, setEdits] = useState<Edits>({});
  const [apart, setApart] = useState(NOBODY_APART);
  const [saved, setSaved] = useState(false);

  useUnsavedChanges(!saved && (apart.size > 0 || Object.keys(edits).length > 0));

  const profiles = useMemo(() => {
    const chosen = new Set(profileIds);
    return found?.filter(({ id }) => chosen.has(id));
  }, [found, profileIds]);
  const people = useMemo(() => byPerson(profiles ?? [], apart), [profiles, apart]);
  const compared = useMemo(() => profiles && comparedOf(people, edits), [profiles, people, edits]);
  const chosen = useMemo(() => Object.values(edits).flatMap((edit) => edit?.employeeId ?? []), [edits]);
  const { employees, room, failed: notCompared, retry, isCompared } = useAlike(compared, chosen);
  const rows = useMemo(() => rowsOf(people, edits, employees ?? []), [people, edits, employees]);
  /** A new one with the email of an employee would be that employee without a word. */
  const settled = compared?.every(isCompared) === true;
  const { added, profiles: linked, people: asked } = useMemo(() => requestOf(rows), [rows]);
  const over = Math.max(0, added - room);

  const onEdit = useCallback(
    (key: string, edit: Edit) => setEdits((all) => ({ ...all, [key]: { ...all[key], ...edit } })),
    [],
  );
  const onApart = useCallback((ids: string[]) => setApart((all) => new Set([...all, ...ids])), []);

  const saving = useMutation({
    mutationFn: (sent: typeof asked) => EmployeesService.employeesControllerAssignProfiles({ people: sent }),
    onSuccess: async (done) => {
      await employeesChanged();
      const left = linked - done.profiles.length;
      const count = { added: done.added, profiles: done.profiles.length };
      notifications.show({ color: "green", message: tr("company.fromProfiles.done", count) });
      if (left > 0) notifications.show({ color: "yellow", message: tr("company.fromProfiles.left", { count: left }) });
      flushSync(() => setSaved(true));
      navigate("/employees");
    },
    onError: async (error) => {
      const limit = limitReachedOf(error, "employees");
      if (limit !== undefined) offerPlans("EMPLOYEES", tr("company.employees.limitReached", { limit }));
      // Another manager may have changed them, or the answer got lost: the page shows what is left
      await Promise.all([employeesChanged(), refetch()]);
    },
  });
  const busy = saving.isPending || saving.isSuccess;
  const problem =
    saving.error && limitReachedOf(saving.error, "employees") === undefined
      ? tr(statusOf(saving.error) === 400 ? "company.fromProfiles.refused" : "company.fromProfiles.failed")
      : undefined;
  const save = () => {
    if (!busy && settled && asked.length > 0 && over === 0) saving.mutate(asked);
  };

  if (profileIds.length === 0) return <Navigate to={choicePath("employees")} replace />;

  return (
    <Stack gap="lg" maw={800}>
      <div>
        <Anchor
          component={Link}
          to={choicePath("employees")}
          onClick={() => keepChoice("employees", profileIds)}
          size="sm"
          c="dimmed"
        >
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {tr("company.fromProfiles.back")}
          </span>
        </Anchor>
        <Title order={1} size="h2" mt="xs">
          {tr("company.fromProfiles.title")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("company.fromProfiles.description")}
        </Text>
      </div>

      {problem && (
        <Alert color="yellow" role="alert">
          {problem}
        </Alert>
      )}
      {failed || (notCompared && !employees) ? (
        <LoadFailed title={tr("profiles.loadFailed")} onRetry={() => {
              void refetch();
              if (notCompared) retry();
            }} />
      ) : !profiles || !employees ? (
        <PageLoader />
      ) : rows.length === 0 ? (
        <Text role="status">{tr("company.fromProfiles.nobody")}</Text>
      ) : (
        <Stack gap="sm" component="section">
          {notCompared && <LoadFailed title={tr("company.employees.loadFailed")} onRetry={retry} />}
          {profiles.length < profileIds.length && (
            <Alert color="yellow">{tr("company.fromProfiles.left", { count: profileIds.length - profiles.length })}</Alert>
          )}
          <Group justify="space-between" align="flex-end">
            <div role="status">
              <Text fw={600}>{tr("company.fromProfiles.count", { added, profiles: linked })}</Text>
              <Text size="sm" c="dimmed">
                {tr("company.import.room", { count: room })}
              </Text>
            </div>
            <Button
              loading={busy}
              disabled={!settled || asked.length === 0 || over > 0}
              onClick={() => save()}
              className="max-md:w-full"
            >
              {tr(added > 0 ? "company.fromProfiles.create" : "company.fromProfiles.link")}
            </Button>
          </Group>
          {over > 0 && (
            <Alert color="yellow">
              <Group justify="space-between" gap="sm">
                <Text size="sm">{tr("company.fromProfiles.over", { count: over })}</Text>
                <Button size="xs" variant="default" onClick={() => offerPlans("EMPLOYEES")}>
                  {tr("company.import.plans")}
                </Button>
              </Group>
            </Alert>
          )}
          <Card withBorder radius="lg" padding={0} component="ul" className="divide-y divide-border">
            {rows.map((row) => (
              <Row key={row.key} row={row} disabled={busy} onEdit={onEdit} onApart={onApart} />
            ))}
          </Card>
        </Stack>
      )}
    </Stack>
  );
}

/** The rows are made anew with every letter typed into one of them; the profiles of each stay the same objects. */
const sameRow = (a: PersonRow, b: PersonRow) =>
  a.profiles === b.profiles &&
  a.employeeId === b.employeeId &&
  a.fullName === b.fullName &&
  a.email === b.email &&
  a.problem === b.problem &&
  a.ticked === b.ticked &&
  a.similar.length === b.similar.length &&
  a.similar.every((employee, index) => employee === b.similar[index]);

type RowProps = {
  row: PersonRow;
  disabled: boolean;
  onEdit: (key: string, edit: Edit) => void;
  onApart: (profileIds: string[]) => void;
};

const Row = memo(
  function Row({ row, disabled, onEdit, onApart }: RowProps) {
    const { tr } = useProfileT();
    const { key, profiles, employeeId, similar, fullName, email, emailOfResume, problem, ticked } = row;
    const [first] = profiles;
    const name = first?.name?.trim() || first?.title || "";
    const problemText = problem && tr(`company.fromProfiles.problem.${problem}`);
    return (
      <li className="p-4">
        <Stack gap="sm">
          <Checkbox
            checked={ticked}
            disabled={disabled || problem !== undefined}
            onChange={(event) => onEdit(key, { ticked: event.currentTarget.checked })}
            styles={{ labelWrapper: { minWidth: 0, flex: 1 } }}
            label={
              <span className="wrap-anywhere">
                <Text component="span" fw={600} display="block">
                  {name}
                </Text>
                <Text component="span" size="sm" c="dimmed" display="block">
                  {tr("company.fromProfiles.profiles", { titles: profiles.map(({ title }) => title).join(", ") })}
                </Text>
              </span>
            }
          />
          <div className="grid gap-3 pl-8 max-md:pl-0 md:grid-cols-3">
            <EmployeeSelect
              known={similar}
              label={tr("company.employee")}
              placeholder={tr("company.fromProfile.new")}
              value={employeeId}
              onChange={(chosen) => onEdit(key, { employeeId: chosen, ticked: undefined })}
              disabled={disabled}
            />
            {employeeId === null && (
              <>
                <TextInput
                  label={tr("company.employees.name")}
                  name={`employee-name-${key}`}
                  // Of somebody else, so the browser has nothing to offer
                  autoComplete="off"
                  maxLength={EMPLOYEE_NAME_MAX_LENGTH}
                  value={fullName}
                  onChange={(event) => onEdit(key, { fullName: event.currentTarget.value })}
                  error={problem === "noName" && problemText}
                  readOnly={disabled}
                />
                <TextInput
                  label={tr("company.employees.email")}
                  name={`employee-email-${key}`}
                  type="email"
                  autoComplete="off"
                  maxLength={EMPLOYEE_EMAIL_MAX_LENGTH}
                  value={email}
                  onChange={(event) => onEdit(key, { email: event.currentTarget.value })}
                  description={emailOfResume && tr("company.fromProfiles.emailHint")}
                  inputWrapperOrder={["label", "input", "description", "error"]}
                  error={(problem === "wrongEmail" || problem === "usedEmail") && problemText}
                  readOnly={disabled}
                />
              </>
            )}
          </div>
          {similar.length > 1 && employeeId === null && (
            <Text size="sm" className="pl-8 wrap-anywhere max-md:pl-0">
              {tr("company.fromProfiles.several", { names: similar.map((one) => one.fullName).join(", ") })}
            </Text>
          )}
          {profiles.length > 1 && (
            <Button
              variant="subtle"
              size="xs"
              className="self-start md:ml-6"
              disabled={disabled}
              onClick={() => onApart(profiles.map(({ id }) => id))}
            >
              {tr("company.fromProfiles.apart")}
            </Button>
          )}
        </Stack>
      </li>
    );
  },
  (before, after) =>
    before.disabled === after.disabled &&
    before.onEdit === after.onEdit &&
    before.onApart === after.onApart &&
    sameRow(before.row, after.row),
);
