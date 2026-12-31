import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  Menu,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
  FilePlus,
  Columns3,
  Gauge,
  MailPlus,
  MailX,
  Mails,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserMinus,
  UserX, UserSearch } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { AuthService, EmployeesService, ProfileDataService } from "@repo/api-client";
import { LoadFailed } from "../../components/load-failed";
import { PageLoader } from "../../components/page-loader";
import { SelectButton } from "../lists/select-button";
import { useInfiniteList } from "../lists/infinite-list";
import { LoadMore } from "../lists/load-more";
import { hiddenOf } from "../lists/selection";
import { useSelectAll } from "../lists/use-select-all";
import { SelectionBar } from "../lists/selection-bar";
import { usePageTitle } from "../page-title/use-page-title";
import { usePlanOffer } from "../plans/offer-context";
import { limitReachedOf, profileLimitOf, statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { freeTitle } from "../profile-data/free-title";
import { fetchAnew } from "../queries/query-changes";
import { Modal } from "../windows/windows";
import { EmployeeForm } from "./employee-form";
import { EmployeeTailoringSetting, useEmployeeTailoring } from "./employee-tailoring";
import { employeeQuery, useEmployeeCounts, useEmployeesChanged } from "./employee-queries";
import { COMPARED_PEOPLE_MAX, comparisonAddress } from "./comparison/comparison";
import { EMPLOYEE_CHANGE } from "./employees";
import { InviteForm } from "./invite-form";
import { InviteMany } from "./invite-many";
import { inviteProblemOf, type InviteProblem } from "./invite-problem";
import { OtherWaysButtons, OtherWaysMenu } from "./other-ways-to-add";
import { doWithEach, sortSelected } from "./selected-employees";
import { SkillLevelsWindow } from "./skill-levels/skill-levels-window";
import { useCompany, type Employee, type EmployeeStatus } from "./use-company";
import { profilesOf } from "./use-employee-filter";

/** In the order of the choice. */
const STATUSES: EmployeeStatus[] = ["none", "noAccount", "invited", "active", "stopped"];

/** The people the company keeps profiles of. */
export function EmployeeList() {
  const { tr } = useProfileT();
  usePageTitle(tr("company.employees.title"));
  const owns = useCompany().status?.company?.role === "OWNER";
  const client = useQueryClient();
  const employeesChanged = useEmployeesChanged();
  const { data: counts, isError: countsFailed, refetch: countAgain } = useEmployeeCounts();
  const { offerPlans } = usePlanOffer();
  const navigate = useNavigate();
  /** A profile is being made: a second press must not make another one. */
  const starting = useRef(false);
  const [search, setSearch] = useState("");
  /** The employee in the form; null for a new one. It stays while the window closes. */
  const [edited, setEdited] = useState<Employee | null>(null);
  const [opened, setOpened] = useState(false);
  /** Changes with every opening: the window still holds the last form while it closes. */
  const [visit, setVisit] = useState(0);
  const busy = useIsMutating({ mutationKey: EMPLOYEE_CHANGE }) > 0;
  const { tailoring, setTailoring } = useEmployeeTailoring();
  const [invited, setInvited] = useState<{ employee: Employee; refused?: InviteProblem }>();
  const [inviting, setInviting] = useState(false);
  const [invitingMany, setInvitingMany] = useState(false);
  /** Whose skill levels are open. */
  const [rated, setRated] = useState<Employee>();
  const [status, setStatus] = useState<EmployeeStatus | null>(null);
  /**
   * As they were when they were selected, by the id; undefined while nobody is being selected. A search or the status
   * only hides those selected before it.
   */
  const [selected, setSelected] = useState<ReadonlyMap<string, Employee>>();
  // The last one with it may have changed
  const shownStatus = !counts || counts.statuses.some((one) => one.status === status) ? status : null;
  const [typed] = useDebouncedValue(search.trim(), 300);
  // An emptied field shows everybody at once
  const query = search.trim() && typed;
  const { filling, known, boxOver, reset, find } = useSelectAll(JSON.stringify([query, shownStatus]));
  const select = (next: ReadonlyMap<string, Employee> | undefined) => {
    reset();
    setSelected(next);
  };
  const list = useInfiniteList<Employee>(
    ["company", "employees", "list", query, shownStatus],
    (cursor, signal) =>
      EmployeesService.employeesControllerFindPage(undefined, cursor, query || undefined, shownStatus ?? undefined, signal),
    { keepsShown: true },
  );

  const openForm = (employee: Employee | null) => {
    setEdited(employee);
    setVisit((count) => count + 1);
    setOpened(true);
  };

  const onSaved = (saved: Employee, invite: boolean) => {
    setOpened(false);
    void employeesChanged();
    // Or the search would hide the new one
    if (!edited) {
      setSearch("");
      setStatus(null);
    }
    notifications.show({
      color: "green",
      message: tr(edited ? "company.employees.saved" : "company.employees.added", { name: saved.fullName }),
    });
    if (invite && saved.email) void inviteNew(saved, saved.email);
  };

  const fail = () => notifications.show({ color: "red", message: tr("profiles.errorGeneric") });

  /** Starts a profile with what is known of the person, without asking for its names: the editor has them. */
  const startProfile = async ({ id: employeeId, fullName }: Employee) => {
    if (starting.current) return;
    starting.current = true;
    try {
      const { id } = await ProfileDataService.profileDataControllerCreate({
        title: await freeTitle(client, tr("company.profileTitle"), employeeId),
        content: { basics: { name: fullName } },
        employeeId,
      });
      navigate(`/profiles/${id}`);
    } catch (error) {
      const limit = profileLimitOf(error);
      if (limit === undefined) return fail();
      offerPlans("PROFILES", tr("profiles.limitReached", { limit }));
    } finally {
      starting.current = false;
    }
  };

  const openInvite = (employee: Employee, refused?: InviteProblem) => {
    setInvited({ employee, refused });
    setVisit((count) => count + 1);
    setInviting(true);
  };

  const onInvited = (email: string) => {
    setInviting(false);
    void employeesChanged();
    notifications.show({ color: "green", message: tr("company.accounts.sent", { email }) });
  };

  /** The person stays added when it fails, and the form tells why and lets the email be corrected. */
  const inviteNew = async (employee: Employee, email: string) => {
    try {
      await AuthService.companyInvitationsControllerSend({ employeeId: employee.id, email });
      onInvited(email);
    } catch (error) {
      openInvite(employee, inviteProblemOf(error));
    }
  };

  const openInviteMany = () => {
    setVisit((count) => count + 1);
    setInvitingMany(true);
  };

  /** Does what concerns the accounts of several employees. Those it failed for stay selected. */
  const { mutate: actOnMany, isPending: working } = useMutation({
    mutationFn: ({ people, action }: { people: Employee[]; action: (employee: Employee) => Promise<unknown>; done: string }) =>
      doWithEach(people, action),
    onSuccess: async (failed, { people, done }) => {
      if (people.length > failed.length) {
        notifications.show({ color: "green", message: tr(done, { count: people.length - failed.length }) });
      }
      if (failed.length > 0) {
        const names = failed.map(({ fullName }) => fullName).join(", ");
        notifications.show({ color: "red", message: tr("company.selected.failed", { names }) });
      }
      // Somebody else may have changed them, also when it failed
      await employeesChanged();
      // As they are now: one who is gone cannot be left selected, as the list may not show them
      const left = await Promise.all(failed.map((one) => fetchAnew(client, employeeQuery(one.id)).catch(() => one)));
      const found = left.flatMap((one) => (one ? [[one.id, one] as const] : []));
      select(found.length > 0 ? new Map(found) : undefined);
    },
  });

  const askForMany = (
    texts: "stop" | "cancel",
    people: Employee[],
    action: (employee: Employee) => Promise<unknown>,
  ) =>
    modals.openConfirmModal({
      title: tr(`company.selected.${texts}Title`, { count: people.length }),
      children: <Text size="sm">{tr(`company.selected.${texts}Text`)}</Text>,
      labels: { confirm: tr(`company.selected.${texts}`), cancel: tr("company.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => actOnMany({ people, action, done: `company.selected.${texts}Done` }),
    });

  /** Does what concerns the account of an employee, and shows how things are after it. */
  const act = async (action: () => Promise<unknown>, done: string, { fullName }: Employee) => {
    try {
      await action();
      notifications.show({ color: "green", message: tr(done, { name: fullName }) });
    } catch (error) {
      const limit = limitReachedOf(error, "managers");
      if (limit === undefined) fail();
      else offerPlans("MANAGERS", tr("company.accounts.managersLimit", { limit }));
    }
    // Somebody else may have changed them, also when it failed
    await employeesChanged();
  };

  const ask = (employee: Employee, texts: "stop" | "manager", confirm: string, onConfirm: () => void) =>
    modals.openConfirmModal({
      title: tr(`company.accounts.${texts}Title`),
      children: (
        <Text size="sm" className="wrap-anywhere">
          {tr(`company.accounts.${texts}Text`, { name: employee.fullName })}
        </Text>
      ),
      labels: { confirm: tr(confirm), cancel: tr("company.cancel") },
      confirmProps: texts === "stop" ? { color: "red" } : undefined,
      onConfirm,
    });

  const accountActions = (employee: Employee): AccountActions => ({
    onInvite: () => openInvite(employee),
    onCancelInvitation: () =>
      void act(
        () => AuthService.companyInvitationsControllerCancel(employee.id),
        "company.accounts.cancelled",
        employee,
      ),
    onStop: () =>
      ask(
        employee,
        "stop",
        "company.accounts.stopConfirm",
        () =>
          void act(
            () => AuthService.companyAccountsControllerDeactivate(employee.id),
            "company.accounts.stopDone",
            employee,
          ),
      ),
    onManager: () =>
      employee.manages
        ? void act(
            () => EmployeesService.employeesControllerRemoveManager(employee.id),
            "company.accounts.managerRemoved",
            employee,
          )
        : ask(
            employee,
            "manager",
            "company.accounts.managerConfirm",
            () =>
              void act(
                () => EmployeesService.employeesControllerAddManager(employee.id),
                "company.accounts.managerDone",
                employee,
              ),
          ),
  });

  const remove = async (employee: Employee) => {
    const { id, fullName, hasAccount } = employee;
    try {
      // The invitation holds the name and the email
      if (employee.status === "invited") {
        await AuthService.companyInvitationsControllerCancel(id);
      }
      // `auth` deletes the account, and with it the employee
      if (hasAccount) await AuthService.companyAccountsControllerDelete(id);
      else await EmployeesService.employeesControllerRemove(id);
    } catch (error) {
      // They have accepted an invitation meanwhile
      if (statusOf(error) === 409) void employeesChanged();
      // Somebody else has deleted them
      if (statusOf(error) !== 404) return fail();
    }
    void employeesChanged();
    notifications.show({ color: "green", message: tr("company.employees.deleted", { name: fullName }) });
  };

  const onDelete = async ({ id }: Employee) => {
    // The warning names the number of profiles as it is now
    const employee = await fetchAnew(client, employeeQuery(id)).catch(() => undefined);
    if (employee === undefined) return fail();
    if (!employee) {
      void employeesChanged();
      return notifications.show({ color: "yellow", message: tr("company.employees.gone") });
    }
    const { fullName: name, profiles, hasAccount } = employee;
    if (hasAccount && !owns) {
      return notifications.show({ color: "yellow", message: tr("company.accounts.askOwner") });
    }
    modals.openConfirmModal({
      title: tr("company.employees.deleteTitle"),
      children: (
        <Stack gap="sm" className="wrap-anywhere">
          <Text size="sm">
            {profiles > 0
              ? tr("company.employees.deleteWithProfiles", { name, count: profiles })
              : tr("company.employees.deleteText", { name })}
          </Text>
          {hasAccount && <Text size="sm">{tr("company.accounts.deleteText")}</Text>}
        </Stack>
      ),
      labels: { confirm: tr("profiles.delete"), cancel: tr("company.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => void remove(employee),
    });
  };

  const statuses = STATUSES.flatMap((value) => counts?.statuses.filter((one) => one.status === value) ?? []);
  const uninvited = statuses.find((one) => one.status === "none")?.count ?? 0;
  const shown = list.items ?? [];
  const shownIds = shown.map(({ id }) => id);
  const everybody = { shown: shownIds, whole: !list.hasMore && !list.loading };
  const all = known(everybody);
  const selecting = selected !== undefined;
  const latest = new Map(shown.map((employee) => [employee.id, employee]));
  const ticked = [...(selected?.values() ?? [])].map((employee) => latest.get(employee.id) ?? employee);
  const selectedIds = new Set(ticked.map(({ id }) => id));
  const { invitees, withoutEmail, invited: withInvitation, active } = sortSelected(ticked);
  const tick = (employees: Employee[], on: boolean) =>
    setSelected((before) => {
      const next = new Map(before);
      for (const employee of employees) {
        if (on) next.set(employee.id, employee);
        else next.delete(employee.id);
      }
      return next;
    });
  /** Selects everybody the search and the status find, also those whose page is not loaded. */
  const selectAll = async (q: string, status: EmployeeStatus | null) => {
    try {
      const found = await find(() => EmployeesService.employeesControllerFindAll(q || undefined, status ?? undefined));
      if (found) tick(found, true);
    } catch {
      fail();
    }
  };
  const selectNobodyOf = (ids: string[]) =>
    setSelected((before) => new Map([...(before ?? [])].filter(([id]) => !ids.includes(id))));
  /** What the owner does with the accounts of those selected. */
  const accountsOfMany = [
    {
      key: "invite",
      label: tr("company.selected.invite"),
      icon: <Mails size={16} />,
      fits: invitees.length,
      onStart: openInviteMany,
    },
    {
      key: "cancel",
      label: tr("company.selected.cancel"),
      icon: <MailX size={16} />,
      fits: withInvitation.length,
      onStart: () =>
        askForMany("cancel", withInvitation, ({ id }) => AuthService.companyInvitationsControllerCancel(id)),
    },
    {
      key: "stop",
      label: tr("company.selected.stop"),
      icon: <UserX size={16} />,
      fits: active.length,
      danger: true,
      onStart: () =>
        askForMany("stop", active, ({ id }) => AuthService.companyAccountsControllerDeactivate(id)),
    },
  ];
  const addButton = (
    <Button leftSection={<Plus size={16} />} onClick={() => openForm(null)} className="max-md:grow">
      {tr("company.employees.add")}
    </Button>
  );

  return (
    <Stack gap="lg" maw={800}>
      <Modal
        opened={opened}
        onClose={() => !busy && setOpened(false)}
        withCloseButton={!busy}
        title={tr(edited ? "company.employees.editTitle" : "company.employees.addTitle")}
      >
        <EmployeeForm
          key={visit}
          employee={edited ?? undefined}
          onCancel={() => setOpened(false)}
          mayInvite={owns}
          onSaved={onSaved}
        />
      </Modal>
      <Modal
        opened={inviting}
        onClose={() => !busy && setInviting(false)}
        withCloseButton={!busy}
        title={tr("company.accounts.inviteTitle")}
      >
        {invited && (
          <InviteForm
            key={visit}
            {...invited}
            onCancel={() => setInviting(false)}
            onSent={onInvited}
          />
        )}
      </Modal>
      <Modal
        opened={invitingMany}
        onClose={() => !busy && setInvitingMany(false)}
        withCloseButton={!busy}
        title={tr("company.inviteMany.title")}
      >
        <InviteMany
          key={visit}
          people={invitees}
          withoutEmail={withoutEmail}
          onClose={() => setInvitingMany(false)}
          onDone={() => {
            void employeesChanged();
            select(undefined);
          }}
        />
      </Modal>
      {rated && <SkillLevelsWindow employee={rated} onClose={() => setRated(undefined)} />}
      <div className="flex justify-between gap-4 max-md:flex-col md:items-end">
        <div className="min-w-0">
          <Title order={1} size="h2">
            {tr("company.employees.title")}
          </Title>
          {counts && (
            <Group gap={0} mt={4} className="gap-x-4 text-muted-foreground">
              <span>{tr("company.employees.used", { count: counts.total, limit: counts.limit })}</span>
              {tailoring && counts.total > 0 && owns && (
                <EmployeeTailoringSetting tailoring={tailoring} onChanged={setTailoring} />
              )}
            </Group>
          )}
        </div>
        {counts && counts.total > 0 && (
          <Group gap="xs" className="shrink-0">
            <Button
              component={Link}
              to="/employees/search"
              variant="default"
              leftSection={<UserSearch size={16} />}
              classNames={{ root: "max-md:grow", section: "max-md:hidden" }}
            >
              {tr("company.search.open")}
            </Button>
            <Group gap="xs" wrap="nowrap" className="max-md:grow">
              {addButton}
              <OtherWaysMenu />
            </Group>
          </Group>
        )}
      </div>

      {!counts ? (
        countsFailed ? (
          <LoadFailed title={tr("company.employees.loadFailed")} onRetry={() => void countAgain()} />
        ) : (
          <PageLoader />
        )
      ) : counts.total === 0 ? (
        <Card withBorder radius="lg" padding="xl">
          <Stack align="center" gap="md">
            <Text ta="center" maw={440}>
              {tr("company.employees.empty")}
            </Text>
            <Group justify="center" gap="xs" className="max-md:w-full">
              {addButton}
              <OtherWaysButtons />
            </Group>
          </Stack>
        </Card>
      ) : (
        <>
          <Group gap="xs">
            <TextInput
              type="search"
              leftSection={<Search size={16} />}
              placeholder={tr("company.employees.search")}
              aria-label={tr("company.employees.search")}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              className="min-w-52 flex-1"
            />
            <SelectButton
              selecting={selecting}
              onClick={() => !working && select(selecting ? undefined : new Map())}
            />
            {statuses.length > 1 && (
              <Select
                aria-label={tr("company.employees.status")}
                placeholder={tr("company.employees.anyStatus")}
                data={statuses.map(({ status: value, count }) => ({
                  value,
                  label: `${tr(`company.employees.statuses.${value}`)} (${count})`,
                }))}
                clearable
                value={shownStatus}
                onChange={(value) => setStatus(value as EmployeeStatus | null)}
                className="max-md:min-w-36 max-md:flex-1 md:w-48"
              />
            )}
            {uninvited > 0 && !selecting && (
              <Button
                variant="default"
                leftSection={<Mails size={16} />}
                onClick={() => {
                  // The list has to be the one of the uninvited before they are asked for
                  flushSync(() => {
                    setSearch("");
                    setStatus("none");
                    select(new Map());
                  });
                  void selectAll("", "none");
                }}
                className="h-10.5 max-md:grow"
              >
                {tr("company.inviteMany.open", { count: uninvited })}
              </Button>
            )}
          </Group>
          {!list.items ? (
            list.failed ? (
              <LoadFailed title={tr("company.employees.loadFailed")} onRetry={list.reload} />
            ) : (
              <PageLoader />
            )
          ) : list.items.length === 0 && !list.loading ? (
            <Text c="dimmed" role="status">
              {tr("company.employees.notFound")}
            </Text>
          ) : (
            <Card withBorder radius="lg" padding={0} component="ul" className="divide-y divide-border">
              {selecting && (
                <li className="px-4 py-3">
                  <Checkbox
                    label={all.complete ? tr("lists.selectAll", { count: all.ids.length }) : tr("profiles.choice.all")}
                    {...boxOver(selectedIds, everybody)}
                    disabled={working || filling}
                    onChange={(event) => (event.currentTarget.checked ? void selectAll(query, shownStatus) : selectNobodyOf(all.ids))}
                  />
                </li>
              )}
              {shown.map((employee) => (
                <EmployeeRow
                  key={employee.id}
                  selection={
                    selected && {
                      checked: selected.has(employee.id),
                      disabled: working || filling,
                      onChange: (on) => tick([employee], on),
                    }
                  }
                  employee={employee}
                  owns={owns}
                  accountActions={accountActions(employee)}
                  onNewProfile={() => void startProfile(employee)}
                  onEdit={() => openForm(employee)}
                  onSkills={() => setRated(employee)}
                  onDelete={() => void onDelete(employee)}
                />
              ))}
            </Card>
          )}
          {list.items && (
            <LoadMore hasMore={list.hasMore} loading={list.loading} failed={list.failed} onLoadMore={list.loadMore} />
          )}
          {selecting && (
            <SelectionBar
              count={ticked.length}
              hidden={hiddenOf(selectedIds, shownIds)}
              busy={working || filling}
              onClear={() => select(new Map())}
              onCancel={() => select(undefined)}
              // Accounts are for the owner only
              actions={[
                ...(owns ? accountsOfMany : []),
                {
                  key: "compare",
                  label: tr("company.compare.open"),
                  icon: <Columns3 size={16} />,
                  fits: ticked.length,
                  max: COMPARED_PEOPLE_MAX,
                  onStart: () => navigate(comparisonAddress({ employeeIds: ticked.map(({ id }) => id) })),
                },
              ]}
            />
          )}
        </>
      )}
    </Stack>
  );
}

type AccountActions = {
  onInvite: () => void;
  onCancelInvitation: () => void;
  onStop: () => void;
  /** Lets them work on the profiles of the company, or no longer. */
  onManager: () => void;
};

const NOT_IN = { variant: "outline", color: "gray" };
const STATUS_LOOKS: Record<EmployeeStatus, { variant: string; color: string }> = {
  none: NOT_IN,
  noAccount: NOT_IN,
  invited: { variant: "light", color: "yellow" },
  active: { variant: "light", color: "green" },
  stopped: { variant: "light", color: "gray" },
};

function EmployeeRow({
  employee,
  selection,
  owns,
  accountActions: { onInvite, onCancelInvitation, onStop, onManager },
  onNewProfile,
  onEdit,
  onSkills,
  onDelete,
}: {
  employee: Employee;
  /** While employees are being selected: all of the row is the box then. */
  selection?: { checked: boolean; disabled: boolean; onChange: (checked: boolean) => void };
  /** Only the owner makes, stops and deletes accounts. */
  owns: boolean;
  accountActions: AccountActions;
  onNewProfile: () => void;
  onEdit: () => void;
  onSkills: () => void;
  onDelete: () => void;
}) {
  const { tr, locale } = useProfileT();
  const { fullName, email, profiles, tailored, manages, status, invitedUntil } = employee;
  const until = invitedUntil && new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(invitedUntil));
  // On wide screens the status stands beside the name, on phones below everything
  const person = (
    <span className="flex flex-wrap items-center gap-x-2.5">
      <Text component="span" display="block" fw={600} className="wrap-anywhere">
        {fullName}
      </Text>
      <Group component="span" gap={6} className="max-md:order-last max-md:mt-1.5 max-md:w-full">
        {manages && (
          <Badge component="span" variant="light" tt="none">
            {tr("company.accounts.manager")}
          </Badge>
        )}
        <Badge component="span" {...STATUS_LOOKS[status]} tt="none" className="text-foreground">
          {tr(`company.accounts.state.${status}`, { date: until ?? "" })}
        </Badge>
      </Group>
      <Text component="span" display="block" size="sm" c="dimmed" className="w-full wrap-anywhere">
        {[
          tr("company.employees.profiles", { count: profiles }),
          tailored > 0 && tr("company.employeeTailoring.count", { count: tailored }),
          email,
        ]
          .filter(Boolean)
          .join(" · ")}
      </Text>
    </span>
  );

  if (selection) {
    return (
      <li className="transition-colors hover:bg-muted has-[:checked]:bg-primary/5">
        <Checkbox
          checked={selection.checked}
          disabled={selection.disabled}
          onChange={(event) => selection.onChange(event.currentTarget.checked)}
          label={person}
          styles={{
            labelWrapper: { minWidth: 0, flex: 1 },
            inner: { margin: "14px 0 0 16px" },
            label: { padding: "12px 16px 12px 12px", cursor: "pointer" },
          }}
        />
      </li>
    );
  }
  return (
    <li className="flex items-center gap-3 pr-4 transition-colors hover:bg-muted">
      <Link to={profilesOf(employee.id)} className="min-w-0 flex-1 rounded-md py-3 pl-4">
        {person}
      </Link>
      <Menu position="bottom-end" withinPortal shadow="md">
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            aria-label={tr("company.employees.actions", { name: fullName })}
            className="shrink-0 pointer-coarse:size-10"
          >
            <MoreHorizontal size={18} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item leftSection={<FilePlus size={14} />} onClick={onNewProfile}>
            {tr("workplace.profiles.new")}
          </Menu.Item>
          <Menu.Item leftSection={<Pencil size={14} />} onClick={onEdit}>
            {tr("company.employees.edit")}
          </Menu.Item>
          <Menu.Item leftSection={<Gauge size={14} />} onClick={onSkills}>
            {tr("company.skillLevels.open")}
          </Menu.Item>
          {owns && (
            <>
              <Menu.Divider />
              {status === "active" ? (
                <>
                  <Menu.Item
                    leftSection={manages ? <UserMinus size={14} /> : <UserCheck size={14} />}
                    onClick={onManager}
                  >
                    {tr(manages ? "company.accounts.removeManager" : "company.accounts.makeManager")}
                  </Menu.Item>
                  <Menu.Item leftSection={<UserX size={14} />} onClick={onStop}>
                    {tr("company.accounts.stop")}
                  </Menu.Item>
                </>
              ) : (
                <Menu.Item leftSection={<MailPlus size={14} />} onClick={onInvite}>
                  {tr(status === "invited" ? "company.accounts.inviteAgain" : "company.accounts.invite")}
                </Menu.Item>
              )}
              {status === "invited" && (
                <Menu.Item leftSection={<MailX size={14} />} onClick={onCancelInvitation}>
                  {tr("company.accounts.cancelInvitation")}
                </Menu.Item>
              )}
            </>
          )}
          <Menu.Divider />
          <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={onDelete}>
            {tr("profiles.delete")}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </li>
  );
}
