import { useEffect, useRef, useState } from "react";
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Card,
  Center,
  Checkbox,
  Group,
  Loader,
  Menu,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
  FilePlus,
  FileSpreadsheet,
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
import { Link, useNavigate } from "react-router-dom";
import { AuthService, EmployeesService, ProfileDataService } from "@repo/api-client";
import { SelectButton } from "../lists/select-button";
import { boxOver, hiddenOf, NONE_SELECTED, withItems, type Selected } from "../lists/selection";
import { SelectionBar } from "../lists/selection-bar";
import { usePageTitle } from "../page-title/use-page-title";
import { usePlanOffer } from "../plans/offer-context";
import { limitReachedOf, profileLimitOf, statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { freeTitle } from "../profile-data/model/names";
import { useResumeLinks } from "../resume-links/links-context";
import { Modal } from "../windows/windows";
import { inviteProblemOf, useEmployeeAccounts, type EmployeeAccount, type InviteProblem } from "./employee-accounts";
import { EmployeeForm } from "./employee-form";
import { EmployeeTailoringCard, useEmployeeTailoring } from "./employee-tailoring";
import { findEmployees } from "./employees";
import { IMPORT_ROUTE } from "./import/route";
import { statusOfEmployee, type EmployeeStatus } from "./invitations";
import { InviteForm } from "./invite-form";
import { InviteMany } from "./invite-many";
import { doWithEach, sortSelected } from "./selected-employees";
import { UploadsLink } from "./uploads/uploads-link";
import { useCompany, type Employee } from "./use-company";
import { profilesOf } from "./use-employee-filter";

const STATUSES: EmployeeStatus[] = ["none", "noAccount", "invited", "active", "stopped"];

/** The people the company keeps profiles of. */
export function EmployeeList() {
  const { tr } = useProfileT();
  usePageTitle(tr("company.employees.title"));
  const { employees: list, employeesFailed, loadEmployees, changeEmployees } = useCompany();
  const { reload: reloadLinks } = useResumeLinks();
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
  const [busy, setBusy] = useState(false);
  const accounts = useEmployeeAccounts();
  const { tailoring, setTailoring } = useEmployeeTailoring();
  const [invited, setInvited] = useState<{ employee: Employee; account: EmployeeAccount; refused?: InviteProblem }>();
  const [inviting, setInviting] = useState(false);
  const [invitingMany, setInvitingMany] = useState(false);
  const [status, setStatus] = useState<EmployeeStatus | null>(null);
  /** Undefined while nobody is being selected. A search or the status only hides those selected before it. */
  const [selected, setSelected] = useState<Selected>();
  /** Something is being done with the selected ones. */
  const [working, setWorking] = useState(false);

  // The provider asks for them once; the numbers of profiles may have changed since
  const known = useRef(list !== undefined);
  useEffect(() => {
    if (known.current) void loadEmployees();
  }, [loadEmployees]);

  const openForm = (employee: Employee | null) => {
    setEdited(employee);
    setVisit((count) => count + 1);
    setOpened(true);
  };

  const onSaved = (saved: Employee, invite: boolean) => {
    setOpened(false);
    changeEmployees((items) => [...items.filter(({ id }) => id !== saved.id), saved]);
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
  const forget = (id: string) => changeEmployees((items) => items.filter((item) => item.id !== id));

  /** Starts a profile with what is known of the person, without asking for its names: the editor has them. */
  const startProfile = async ({ id: employeeId, fullName }: Employee) => {
    if (starting.current) return;
    starting.current = true;
    try {
      const { items } = await ProfileDataService.profileDataControllerFindPage(
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        employeeId,
      );
      const { id } = await ProfileDataService.profileDataControllerCreate({
        title: freeTitle(
          tr("company.profileTitle"),
          items.map(({ title }) => title),
        ),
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
    setInvited({ employee, account: accounts.of(employee) ?? { state: "none" }, refused });
    setVisit((count) => count + 1);
    setInviting(true);
  };

  const onInvited = (email: string) => {
    setInviting(false);
    void accounts.reload();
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
  const actOnMany = async (people: Employee[], action: (employee: Employee) => Promise<unknown>, done: string) => {
    setWorking(true);
    const failed = await doWithEach(people, action);
    if (people.length > failed.length) {
      notifications.show({ color: "green", message: tr(done, { count: people.length - failed.length }) });
    }
    if (failed.length > 0) {
      const names = failed.map(({ fullName }) => fullName).join(", ");
      notifications.show({ color: "red", message: tr("company.selected.failed", { names }) });
    }
    // Somebody else may have changed them, also when it failed
    await Promise.all([accounts.reload(), loadEmployees()]);
    setSelected(failed.length > 0 ? new Set(failed.map(({ id }) => id)) : undefined);
    setWorking(false);
  };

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
      onConfirm: () => void actOnMany(people, action, `company.selected.${texts}Done`),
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
    await Promise.all([accounts.reload(), loadEmployees()]);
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
      // `api` knows nothing of the invitation, which holds the name and the email
      if (accounts.of(employee)?.state === "invited") {
        await AuthService.companyInvitationsControllerCancel(id);
      }
      // `auth` deletes the account, and with it the employee
      if (hasAccount) await AuthService.companyAccountsControllerDelete(id);
      else await EmployeesService.employeesControllerRemove(id);
    } catch (error) {
      // They have accepted an invitation meanwhile
      if (statusOf(error) === 409) {
        void loadEmployees();
        void accounts.reload();
      }
      // Somebody else has deleted them
      if (statusOf(error) !== 404) return fail();
    }
    forget(id);
    reloadLinks();
    notifications.show({ color: "green", message: tr("company.employees.deleted", { name: fullName }) });
  };

  const onDelete = async ({ id }: Employee) => {
    // The warning names the number of profiles as it is now
    const latest = await loadEmployees();
    if (!latest) return fail();
    const employee = latest.items.find((item) => item.id === id);
    if (!employee) return notifications.show({ color: "yellow", message: tr("company.employees.gone") });
    const { fullName: name, profiles, hasAccount } = employee;
    if (hasAccount && !accounts.owns) {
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

  const items = list?.items;
  const statusIn = (employee: Employee) =>
    statusOfEmployee(employee, { owns: accounts.owns, account: accounts.of(employee) });
  const uninvited = items?.filter((employee) => statusIn(employee) === "none") ?? [];
  const statuses = STATUSES.map((value) => ({
    value,
    count: items?.filter((employee) => statusIn(employee) === value).length ?? 0,
  })).filter(({ count }) => count > 0);
  // The last one with it may have changed
  const shownStatus = statuses.some(({ value }) => value === status) ? status : null;
  const found =
    items && findEmployees(items, search).filter((employee) => !shownStatus || statusIn(employee) === shownStatus);
  const selecting = selected !== undefined;
  const ticked = items?.filter(({ id }) => selected?.has(id)) ?? [];
  const foundIds = found?.map(({ id }) => id) ?? [];
  const { invitees, withoutEmail, invited: withInvitation, active } = sortSelected(
    ticked.map((employee) => ({ employee, account: accounts.of(employee) })),
  );
  const tick = (ids: string[], on: boolean) => setSelected((current) => withItems(current ?? NONE_SELECTED, ids, on));
  const addButton = (
    <Button leftSection={<Plus size={16} />} onClick={() => openForm(null)} className="max-md:w-full">
      {tr("company.employees.add")}
    </Button>
  );

  const importButton = (
    <Button
      component={Link}
      to={IMPORT_ROUTE}
      variant="default"
      leftSection={<FileSpreadsheet size={16} />}
      className="max-md:w-full"
    >
      {tr("company.import.open")}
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
          busy={busy}
          onBusy={setBusy}
          onCancel={() => setOpened(false)}
          mayInvite={accounts.owns}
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
            busy={busy}
            onBusy={setBusy}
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
          busy={busy}
          onBusy={setBusy}
          onClose={() => setInvitingMany(false)}
          onDone={() => {
            void accounts.reload();
            setSelected(undefined);
          }}
        />
      </Modal>
      <Group justify="space-between" align="flex-end" gap="md">
        <div>
          <Title order={1} size="h2">
            {tr("company.employees.title")}
          </Title>
          {list && (
            <Text c="dimmed" mt={4}>
              {tr("company.employees.used", { count: list.items.length, limit: list.limit })}
            </Text>
          )}
        </div>
        {items && items.length > 0 && (
          <Group gap="xs" className="max-md:w-full">
            <Button
              component={Link}
              to="/employees/search"
              variant="default"
              leftSection={<UserSearch size={16} />}
              className="max-md:w-full"
            >
              {tr("company.search.open")}
            </Button>
            <UploadsLink />
            {importButton}
            {addButton}
          </Group>
        )}
      </Group>

      {!items ? (
        employeesFailed ? (
          <Alert color="red" title={tr("company.employees.loadFailed")}>
            <Button size="xs" variant="light" color="red" onClick={() => void loadEmployees()}>
              {tr("profiles.retry")}
            </Button>
          </Alert>
        ) : (
          <Center py="xl">
            <Loader />
          </Center>
        )
      ) : items.length === 0 ? (
        <Card withBorder radius="lg" padding="xl">
          <Stack align="center" gap="md">
            <Text ta="center" maw={440}>
              {tr("company.employees.empty")}
            </Text>
            <Group justify="center" gap="xs" className="max-md:w-full">
              {addButton}
              {importButton}
              <UploadsLink />
            </Group>
          </Stack>
        </Card>
      ) : (
        <>
          {tailoring && <EmployeeTailoringCard tailoring={tailoring} onChanged={setTailoring} />}
          <Group gap="xs" wrap="nowrap">
            <TextInput
              type="search"
              leftSection={<Search size={16} />}
              placeholder={tr("company.employees.search")}
              aria-label={tr("company.employees.search")}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              className="flex-1"
            />
            {/* All that can be done with several of them concerns their accounts, which only the owner has */}
            {accounts.owns && (
              <SelectButton
                selecting={selecting}
                onClick={() => !working && setSelected(selecting ? undefined : NONE_SELECTED)}
              />
            )}
          </Group>
          {(statuses.length > 1 || (uninvited.length > 0 && !selecting)) && (
            <Group justify="space-between" gap="xs">
              {statuses.length > 1 && (
                <Select
                  aria-label={tr("company.employees.status")}
                  placeholder={tr("company.employees.anyStatus")}
                  data={statuses.map(({ value, count }) => ({
                    value,
                    label: `${tr(`company.employees.statuses.${value}`)} (${count})`,
                  }))}
                  clearable
                  value={shownStatus}
                  onChange={(value) => setStatus(value as EmployeeStatus | null)}
                  className="max-md:w-full"
                />
              )}
              {uninvited.length > 0 && !selecting && (
                <Button
                  variant="default"
                  leftSection={<Mails size={16} />}
                  onClick={() => {
                    setSearch("");
                    setStatus("none");
                    setSelected(new Set(uninvited.map(({ id }) => id)));
                  }}
                  className="max-md:w-full"
                >
                  {tr("company.inviteMany.open", { count: uninvited.length })}
                </Button>
              )}
            </Group>
          )}
          {accounts.failed && (
            <Alert color="red" title={tr("company.accounts.loadFailed")}>
              <Button size="xs" variant="light" color="red" onClick={() => void accounts.reload()}>
                {tr("profiles.retry")}
              </Button>
            </Alert>
          )}
          {found?.length === 0 ? (
            <Text c="dimmed" role="status">
              {tr("company.employees.notFound")}
            </Text>
          ) : (
            <Card withBorder radius="lg" padding={0} component="ul" className="divide-y divide-border">
              {selecting && (
                <li className="px-4 py-3">
                  <Checkbox
                    label={tr("lists.selectAll", { count: foundIds.length })}
                    {...boxOver(selected, foundIds)}
                    disabled={working}
                    onChange={(event) => tick(foundIds, event.currentTarget.checked)}
                  />
                </li>
              )}
              {found?.map((employee) => (
                <EmployeeRow
                  key={employee.id}
                  selection={
                    selected && {
                      checked: selected.has(employee.id),
                      disabled: working,
                      onChange: (on) => tick([employee.id], on),
                    }
                  }
                  employee={employee}
                  account={accounts.of(employee)}
                  status={statusIn(employee)}
                  tailored={tailoring?.employees.find(({ id }) => id === employee.id)?.used}
                  accountActions={accountActions(employee)}
                  onNewProfile={() => void startProfile(employee)}
                  onEdit={() => openForm(employee)}
                  onDelete={() => void onDelete(employee)}
                />
              ))}
            </Card>
          )}
          {selecting && (
            <SelectionBar
              count={ticked.length}
              hidden={hiddenOf(new Set(ticked.map(({ id }) => id)), foundIds)}
              busy={working}
              onClear={() => setSelected(NONE_SELECTED)}
              onCancel={() => setSelected(undefined)}
              actions={[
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
  account,
  status,
  tailored,
  accountActions: { onInvite, onCancelInvitation, onStop, onManager },
  onNewProfile,
  onEdit,
  onDelete,
}: {
  employee: Employee;
  /** While employees are being selected: all of the row is the box then. */
  selection?: { checked: boolean; disabled: boolean; onChange: (checked: boolean) => void };
  /** Only the owner sees it. */
  account: EmployeeAccount | undefined;
  /** Undefined until it is known. */
  status: EmployeeStatus | undefined;
  /** How often they have tailored at the cost of the company in their running period. */
  tailored: number | undefined;
  accountActions: AccountActions;
  onNewProfile: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { tr, locale } = useProfileT();
  const { fullName, email, profiles, manages } = employee;
  const state = account?.state ?? "none";
  const until =
    account?.invitedUntil &&
    new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(account.invitedUntil));
  const person = (
    <>
      <Text component="span" display="block" fw={600} className="wrap-anywhere">
        {fullName}
      </Text>
      <Text component="span" display="block" size="sm" c="dimmed" className="wrap-anywhere">
        {[
          tr("company.employees.profiles", { count: profiles }),
          tailored && tr("company.employeeTailoring.count", { count: tailored }),
          email,
        ]
          .filter(Boolean)
          .join(" · ")}
      </Text>
      {(manages || status) && (
        <Group component="span" gap={6} mt={6}>
          {manages && (
            <Badge component="span" variant="light" tt="none">
              {tr("company.accounts.manager")}
            </Badge>
          )}
          {status && (
            <Badge component="span" {...STATUS_LOOKS[status]} tt="none" className="text-foreground">
              {tr(`company.accounts.state.${status}`, { date: until ?? "" })}
            </Badge>
          )}
        </Group>
      )}
    </>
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
          {account && (
            <>
              <Menu.Divider />
              {state === "active" ? (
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
                  {tr(state === "invited" ? "company.accounts.inviteAgain" : "company.accounts.invite")}
                </Menu.Item>
              )}
              {state === "invited" && (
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
