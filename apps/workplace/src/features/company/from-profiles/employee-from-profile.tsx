import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert, Button, Center, Group, Loader, Radio, Stack, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EmployeesService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { usePlanOffer } from "../../plans/offer-context";
import { limitReachedOf, statusOf } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { Modal } from "../../windows/windows";
import { EMPLOYEE_CHANGE, EMPLOYEE_EMAIL_MAX_LENGTH, EMPLOYEE_NAME_MAX_LENGTH } from "../employees";
import { employeesLike } from "@repo/same-person";
import { employeeQuery, useEmployeesChanged } from "../employee-queries";
import { useAlike } from "../use-alike";
import type { Employee } from "../use-company";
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

/** Makes an employee of whom a profile without one names; mounted while it is open. */
export function EmployeeFromProfile({ profileId, resume, onClose, onDone, onTaken }: Props) {
  const { tr } = useProfileT();
  const [shown] = useState(resume);
  const { data, isError: failed, refetch } = useQuery({
    queryKey: ["company", "profile-without-employee", profileId],
    queryFn: async () =>
      (await EmployeesService.employeesControllerProfilesWithout()).find(({ id }) => id === profileId) ?? null,
    enabled: shown === undefined,
    gcTime: 0,
  });
  const found = shown ?? data;
  // The form suggests an employee once, so it waits for the comparison
  const person = found && newEmployeeOf(found);
  const alike = useAlike(person ? [{ name: person.fullName, email: person.email }] : undefined);
  const busy = useIsMutating({ mutationKey: EMPLOYEE_CHANGE }) > 0;

  const taken = () => {
    notifications.show({ color: "yellow", message: tr("company.fromProfile.taken") });
    onClose();
    onTaken();
  };
  const latestTaken = useRef(taken);
  useEffect(() => {
    latestTaken.current = taken;
  });

  const gone = found === null;
  useEffect(() => {
    if (gone) latestTaken.current();
  }, [gone]);

  return (
    <Modal
      opened
      onClose={() => !busy && onClose()}
      title={tr("company.fromProfile.title")}
      transitionProps={{ duration: 0 }}
    >
      {found && alike.employees ? (
        <PersonForm
          profileId={profileId}
          resume={found}
          known={alike.employees}
          onCancel={onClose}
          onTaken={taken}
          onDone={(assigned) => {
            onClose();
            onDone(assigned);
          }}
        />
      ) : failed || (found && alike.failed) ? (
        <Alert color="red" role="alert">
          <Stack gap="xs" align="flex-start">
            {tr("profiles.errorGeneric")}
            <Button size="xs" variant="light" color="red" onClick={() => (alike.failed ? alike.retry() : void refetch())}>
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
  known,
  onCancel,
  onTaken,
  onDone,
}: {
  profileId: string;
  resume: InResume;
  /** The employees whom the resume may be of. */
  known: Employee[];
  onCancel: () => void;
  onTaken: () => void;
  onDone: (assigned: Assigned) => void;
}) {
  const { tr } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const client = useQueryClient();
  const employeesChanged = useEmployeesChanged();
  const [suggested] = useState(() => newEmployeeOf(resume));
  const [person, setPerson] = useState(suggested);
  const named = { name: person.fullName, email: person.email };
  const { employees = known, failed, retry, isCompared } = useAlike([named]);
  const similar = employeesLike(employees, named);
  /** An employee who is alike is suggested once: while a name is typed, the fields must not go away. */
  const [chosen, setChosen] = useState<string | undefined>(() => {
    const [first, ...others] = similar;
    return !first ? NEW : others.length > 0 ? undefined : first.id;
  });
  /** The api gives the profile to whoever has the email of a new one: the manager has to see them first. */
  const settled = chosen !== NEW || isCompared(named);
  const [problem, setProblem] = useState<string>();
  const fullName = person.fullName.trim();

  const { mutate: assign, isPending: busy } = useMutation({
    mutationKey: EMPLOYEE_CHANGE,
    mutationFn: (whose: string) =>
      EmployeesService.employeesControllerAssignProfiles({
        people: [
          {
            profileIds: [profileId],
            ...(whose === NEW
              ? { newEmployee: { fullName, email: person.email.trim() || null } }
              : { employeeId: whose }),
          },
        ],
      }),
    onMutate: () => setProblem(undefined),
    onSuccess: async ({ profiles: [profile], updatedAt }) => {
      if (!profile) return onTaken();
      const { employeeId: id, before } = profile;
      void employeesChanged();
      // By the email it may be somebody with another name
      const whose = await client.fetchQuery(employeeQuery(id)).catch(() => undefined);
      const employee = { id, fullName: whose?.fullName ?? fullName };
      notifications.show({ color: "green", message: tr("company.fromProfile.done", { name: employee.fullName }) });
      onDone({ employee, before, updatedAt });
    },
    onError: (error, whose) => {
      if (statusOf(error) === 404) return onTaken();
      const limit = limitReachedOf(error, "employees");
      if (limit !== undefined) offerPlans("EMPLOYEES", tr("company.employees.limitReached", { limit }));
      else if (statusOf(error) !== 400) setProblem(tr("profiles.errorGeneric"));
      else if (whose === NEW) setProblem(tr("company.employees.invalid"));
      else {
        // Deleted in the meantime
        void employeesChanged();
        setChosen(NEW);
        setProblem(tr("company.employees.gone"));
      }
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!busy && settled && chosen) assign(chosen);
  };

  return (
    <form onSubmit={submit}>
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
        {chosen === NEW && failed && <LoadFailed title={tr("company.employees.loadFailed")} onRetry={retry} />}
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
        <Button type="submit" loading={busy} disabled={!settled || !chosen || (chosen === NEW && !fullName)}>
          {tr(chosen === NEW || !chosen ? "company.fromProfile.create" : "company.fromProfile.link")}
        </Button>
      </Group>
    </form>
  );
}
