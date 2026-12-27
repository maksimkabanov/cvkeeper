import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert, Button, Center, Group, Loader, Radio, Stack, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { EmployeesService } from "@repo/api-client";
import { usePlanOffer } from "../../plans/offer-context";
import { limitReachedOf, statusOf } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { Modal } from "../../windows/windows";
import { EMPLOYEE_EMAIL_MAX_LENGTH, EMPLOYEE_NAME_MAX_LENGTH } from "../employees";
import { employeesLike } from "../uploads/same-person";
import { useCompany, type Employee } from "../use-company";
import { newEmployeeOf, type InResume } from "./resume-person";

/** Whose the profile is now, and its versions before and after that. */
export type Assigned = { employee: Pick<Employee, "id" | "fullName">; before: string; updatedAt: string };

type Props = {
  profileId: string;
  /** Whom the resume names, where it is on the screen; else it is asked for. */
  resume?: InResume;
  onClose: () => void;
  onDone: (assigned: Assigned) => void;
  /** The profile is gone or has an employee by now. */
  onTaken: () => void;
};

/** Makes an employee of whom a profile without one names; mounted while it is open and the employees are known. */
export function EmployeeFromProfile({ profileId, resume, onClose, onDone, onTaken }: Props) {
  const { tr } = useProfileT();
  const [found, setFound] = useState(resume);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const taken = () => {
    notifications.show({ color: "yellow", message: tr("company.fromProfile.taken") });
    onClose();
    onTaken();
  };
  const latestTaken = useRef(taken);
  useEffect(() => {
    latestTaken.current = taken;
  });

  useEffect(() => {
    if (found || failed) return;
    let cancelled = false;
    EmployeesService.employeesControllerProfilesWithout().then(
      (profiles) => {
        if (cancelled) return;
        const profile = profiles.find(({ id }) => id === profileId);
        if (profile) setFound(profile);
        else latestTaken.current();
      },
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [profileId, found, failed]);

  return (
    <Modal
      opened
      onClose={() => !busy && onClose()}
      title={tr("company.fromProfile.title")}
      transitionProps={{ duration: 0 }}
    >
      {found ? (
        <PersonForm
          profileId={profileId}
          resume={found}
          busy={busy}
          onBusy={setBusy}
          onCancel={onClose}
          onTaken={taken}
          onDone={(assigned) => {
            onClose();
            onDone(assigned);
          }}
        />
      ) : failed ? (
        <Alert color="red" role="alert">
          <Stack gap="xs" align="flex-start">
            {tr("profiles.errorGeneric")}
            <Button size="xs" variant="light" color="red" onClick={() => setFailed(false)}>
              {tr("profiles.retry")}
            </Button>
          </Stack>
        </Alert>
      ) : (
        <Center py="md">
          <Loader />
        </Center>
      )}
    </Modal>
  );
}

const NEW = "new";

function PersonForm({
  profileId,
  resume,
  busy,
  onBusy,
  onCancel,
  onTaken,
  onDone,
}: {
  profileId: string;
  resume: InResume;
  busy: boolean;
  onBusy: (busy: boolean) => void;
  onCancel: () => void;
  onTaken: () => void;
  onDone: (assigned: Assigned) => void;
}) {
  const { tr } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const { employees, loadEmployees } = useCompany();
  const [suggested] = useState(() => newEmployeeOf(resume));
  const [person, setPerson] = useState(suggested);
  const like = (named: typeof person) =>
    employeesLike(employees?.items ?? [], { name: named.fullName, email: named.email });
  /** An employee who is alike is suggested once: while a name is typed, the fields must not go away. */
  const [chosen, setChosen] = useState<string | undefined>(() => {
    const [first, ...others] = like(person);
    return !first ? NEW : others.length > 0 ? undefined : first.id;
  });
  const [problem, setProblem] = useState<string>();
  const similar = like(person);
  const fullName = person.fullName.trim();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !chosen) return;
    onBusy(true);
    setProblem(undefined);
    try {
      const { profiles, updatedAt } = await EmployeesService.employeesControllerAssignProfiles({
        people: [
          {
            profileIds: [profileId],
            ...(chosen === NEW
              ? { newEmployee: { fullName, email: person.email.trim() || null } }
              : { employeeId: chosen }),
          },
        ],
      });
      const [profile] = profiles;
      if (!profile) return onTaken();
      const { employeeId: id, before } = profile;
      const known = (await loadEmployees())?.items ?? employees?.items;
      const employee = { id, fullName: known?.find((one) => one.id === id)?.fullName ?? fullName };
      notifications.show({ color: "green", message: tr("company.fromProfile.done", { name: employee.fullName }) });
      onDone({ employee, before, updatedAt });
    } catch (error) {
      if (statusOf(error) === 404) return onTaken();
      const limit = limitReachedOf(error, "employees");
      if (limit !== undefined) offerPlans("EMPLOYEES", tr("company.employees.limitReached", { limit }));
      else if (statusOf(error) !== 400) setProblem(tr("profiles.errorGeneric"));
      else if (chosen === NEW) setProblem(tr("company.employees.invalid"));
      else {
        // Deleted in the meantime
        void loadEmployees();
        setChosen(NEW);
        setProblem(tr("company.employees.gone"));
      }
    } finally {
      onBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
        {similar.length > 0 && (
          <Radio.Group
            label={tr("company.fromProfile.similar")}
            value={chosen ?? null}
            onChange={setChosen}
            className="wrap-anywhere"
          >
            <Stack gap="xs" mt="xs">
              {similar.map(({ id, fullName: name, email }) => (
                <Radio key={id} value={id} label={name} description={email} disabled={busy} />
              ))}
              <Radio value={NEW} label={tr("company.fromProfile.new")} disabled={busy} />
            </Stack>
          </Radio.Group>
        )}
        {chosen === NEW && (
          <>
            <TextInput
              data-autofocus
              label={tr("company.employees.name")}
              name="employee-name"
              // Of somebody else, so the browser has nothing to offer
              autoComplete="off"
              maxLength={EMPLOYEE_NAME_MAX_LENGTH}
              value={person.fullName}
              onChange={({ currentTarget: { value } }) => setPerson((now) => ({ ...now, fullName: value }))}
              readOnly={busy}
            />
            <TextInput
              label={tr("company.employees.email")}
              description={person.email && person.email === suggested.email && tr("company.fromProfile.emailHint")}
              name="employee-email"
              type="email"
              autoComplete="off"
              maxLength={EMPLOYEE_EMAIL_MAX_LENGTH}
              value={person.email}
              onChange={({ currentTarget: { value } }) => setPerson((now) => ({ ...now, email: value }))}
              readOnly={busy}
            />
          </>
        )}
        {problem && (
          <Alert color="yellow" role="alert">
            {problem}
          </Alert>
        )}
      </Stack>
      <Group justify="flex-end" mt="md" gap="xs">
        <Button variant="default" onClick={onCancel} disabled={busy}>
          {tr("company.cancel")}
        </Button>
        <Button type="submit" loading={busy} disabled={!chosen || (chosen === NEW && !fullName)}>
          {tr(chosen === NEW || !chosen ? "company.fromProfile.create" : "company.fromProfile.link")}
        </Button>
      </Group>
    </form>
  );
}
