import { useEffect, useRef, useState } from "react";
import { ActionIcon, Alert, Button, Card, Center, Group, Loader, Menu, Stack, Text, TextInput, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { FilePlus, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { EmployeesService, ProfileDataService } from "@repo/api-client";
import { usePageTitle } from "../page-title/use-page-title";
import { usePlanOffer } from "../plans/offer-context";
import { profileLimitOf, statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { freeTitle } from "../profile-data/model/names";
import { useResumeLinks } from "../resume-links/links-context";
import { Modal } from "../windows/windows";
import { EmployeeForm } from "./employee-form";
import { findEmployees } from "./employees";
import { useCompany, type Employee } from "./use-company";
import { profilesOf } from "./use-employee-filter";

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

  const onSaved = (saved: Employee) => {
    setOpened(false);
    changeEmployees((items) => [...items.filter(({ id }) => id !== saved.id), saved]);
    // Or the search would hide the new one
    if (!edited) setSearch("");
    notifications.show({
      color: "green",
      message: tr(edited ? "company.employees.saved" : "company.employees.added", { name: saved.fullName }),
    });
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
        title: freeTitle(tr("company.profileTitle"), items.map(({ title }) => title)),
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

  const remove = async ({ id, fullName }: Employee) => {
    try {
      await EmployeesService.employeesControllerRemove(id);
    } catch (error) {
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
    const { fullName: name, profiles } = employee;
    modals.openConfirmModal({
      title: tr("company.employees.deleteTitle"),
      children: (
        <Text size="sm" className="wrap-anywhere">
          {profiles > 0
            ? tr("company.employees.deleteWithProfiles", { name, count: profiles })
            : tr("company.employees.deleteText", { name })}
        </Text>
      ),
      labels: { confirm: tr("profiles.delete"), cancel: tr("company.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => void remove(employee),
    });
  };

  const items = list?.items;
  const found = items && findEmployees(items, search);
  const addButton = (
    <Button leftSection={<Plus size={16} />} onClick={() => openForm(null)} className="max-md:w-full">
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
          busy={busy}
          onBusy={setBusy}
          onCancel={() => setOpened(false)}
          onSaved={onSaved}
        />
      </Modal>
      <Group justify="space-between" align="flex-end" gap="md">
        <div>
          <Title order={1} size="h2">{tr("company.employees.title")}</Title>
          {list && (
            <Text c="dimmed" mt={4}>
              {tr("company.employees.used", { count: list.items.length, limit: list.limit })}
            </Text>
          )}
        </div>
        {items && items.length > 0 && addButton}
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
            {addButton}
          </Stack>
        </Card>
      ) : (
        <>
          <TextInput
            type="search"
            leftSection={<Search size={16} />}
            placeholder={tr("company.employees.search")}
            aria-label={tr("company.employees.search")}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
          {found?.length === 0 ? (
            <Text c="dimmed" role="status">
              {tr("company.employees.notFound")}
            </Text>
          ) : (
            <Card withBorder radius="lg" padding={0} component="ul" className="divide-y divide-border">
              {found?.map((employee) => (
                <EmployeeRow
                  key={employee.id}
                  employee={employee}
                  onNewProfile={() => void startProfile(employee)}
                  onEdit={() => openForm(employee)}
                  onDelete={() => void onDelete(employee)}
                />
              ))}
            </Card>
          )}
        </>
      )}
    </Stack>
  );
}

function EmployeeRow({
  employee,
  onNewProfile,
  onEdit,
  onDelete,
}: {
  employee: Employee;
  onNewProfile: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { tr } = useProfileT();
  const { fullName, email, profiles } = employee;
  return (
    <li className="flex items-center gap-3 pr-4 transition-colors hover:bg-muted">
      <Link to={profilesOf(employee.id)} className="min-w-0 flex-1 rounded-md py-3 pl-4">
        <Text fw={600} className="wrap-anywhere">
          {fullName}
        </Text>
        <Text size="sm" c="dimmed" className="wrap-anywhere">
          {[tr("company.employees.profiles", { count: profiles }), email].filter(Boolean).join(" · ")}
        </Text>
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
          <Menu.Divider />
          <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={onDelete}>
            {tr("profiles.delete")}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </li>
  );
}
