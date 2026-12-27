import { useState } from "react";
import { Button, Checkbox, Group, Stack, Text } from "@mantine/core";
import { useProfileT } from "../profile-data/i18n";
import { InviteResult } from "./invite-result";
import type { Employee } from "./use-company";
import { useInviting } from "./use-inviting";

type Props = {
  /** Those without an account and an invitation. */
  employees: Employee[];
  busy: boolean;
  onBusy: (busy: boolean) => void;
  onClose: () => void;
  /** After the last invitation, however it went. */
  onDone: () => void;
};

/** Chooses whom to invite to accounts of the company, and invites them. */
export function InviteMany({ employees, busy, onBusy, onClose, onDone }: Props) {
  const { tr } = useProfileT();
  // Those invited leave the list of the page while the result is read
  const [people] = useState(employees);
  const reachable = people.flatMap((employee) => (employee.email ? [{ employee, email: employee.email }] : []));
  const [chosen, setChosen] = useState(() => new Set(reachable.map(({ employee }) => employee.id)));
  const { progress, report, invite } = useInviting();

  const tick = (id: string, ticked: boolean) =>
    setChosen((current) => {
      const next = new Set(current);
      if (ticked) next.add(id);
      else next.delete(id);
      return next;
    });

  const submit = async () => {
    if (busy) return;
    onBusy(true);
    await invite(reachable.filter(({ employee }) => chosen.has(employee.id)));
    onBusy(false);
    onDone();
  };

  if (progress || report) {
    return (
      <Stack gap="md">
        <InviteResult progress={progress} report={report} />
        <Group justify="flex-end">
          <Button onClick={onClose} loading={busy}>
            {tr("company.inviteMany.close")}
          </Button>
        </Group>
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      <Text size="sm">{tr("company.inviteMany.text")}</Text>
      {reachable.length > 1 && (
        <Checkbox
          label={tr("company.inviteMany.all")}
          checked={chosen.size === reachable.length}
          indeterminate={chosen.size > 0 && chosen.size < reachable.length}
          onChange={(event) =>
            setChosen(new Set(event.currentTarget.checked ? reachable.map(({ employee }) => employee.id) : []))
          }
        />
      )}
      <ul className="divide-y divide-border rounded-lg border border-border">
        {people.map(({ id, fullName, email }) => (
          <li key={id} className="px-4 py-3">
            <Checkbox
              checked={chosen.has(id)}
              disabled={!email}
              onChange={(event) => tick(id, event.currentTarget.checked)}
              label={
                <span className="wrap-anywhere">
                  <Text component="span" fw={600} display="block">
                    {fullName}
                  </Text>
                  <Text component="span" size="sm" c="dimmed" display="block">
                    {email ?? tr("company.inviteMany.noEmail")}
                  </Text>
                </span>
              }
            />
          </li>
        ))}
      </ul>
      <Group justify="flex-end" gap="xs">
        <Button variant="default" onClick={onClose}>
          {tr("company.cancel")}
        </Button>
        <Button disabled={chosen.size === 0} onClick={() => void submit()}>
          {tr("company.inviteMany.send", { count: chosen.size })}
        </Button>
      </Group>
    </Stack>
  );
}
