import { useCallback, useRef, useState } from "react";
import { Alert, Button, Group, Stack, TextInput } from "@mantine/core";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EmployeeSelect } from "../../company/employee-select";
import { useHasEmployees } from "../../company/employee-queries";
import { useCompany } from "../../company/use-company";
import { Modal } from "../../windows/windows";
import { freeTitle, freeTitleQuery } from "../free-title";
import { useProfileT } from "../i18n";
import { projectSchema, titleSchema } from "../model/schema";

export type ProfileNames = {
  title: string;
  project: string;
  /** Whose resume it is; left out for nobody and outside of a company. */
  employeeId?: string | null;
};

type NameRequest = {
  heading: string;
  confirm: string;
  title: string;
  /** Left out where the project is not asked for. */
  project?: string;
  /** Left out where it is not asked for; managers of a company choose it, for the others it stays. */
  employeeId?: string | null;
  /** Whose profiles the title must differ from (null for those of nobody): it gets a number, until one is typed. */
  newFor?: string | null;
  /** The employee is asked for first, as the title is there already. */
  startsWithEmployee?: boolean;
  /**
   * Uses the names while the dialog is still open. A returned text says why
   * they were refused: it is shown in the dialog, which stays open.
   */
  submit?: (names: ProfileNames) => Promise<string | undefined>;
};

type Pending = NameRequest & { resolve: (names: ProfileNames | null) => void };

/** A click that shows nothing for longer looks lost. */
const TITLE_WAIT_MS = 1_000;

/** Asks for the names of a profile in a dialog; resolves to `null` when cancelled. */
export function useNameDialog() {
  const client = useQueryClient();
  const [request, setRequest] = useState<Pending>();
  // Known before the dialog opens, or the field would come late
  useHasEmployees();
  const { mutate: submit, isPending: busy, data: problem, reset } = useMutation({
    mutationFn: async (names: ProfileNames) => request?.submit?.(names),
    onSuccess: (refused, names) => {
      if (refused === undefined) settle(names);
    },
  });

  /** Counts what was asked: only the last one opens the dialog. */
  const asks = useRef(0);
  const ask = useCallback(
    async (asked: NameRequest) => {
      const number = ++asks.current;
      // Before the dialog opens, or the title would change under the cursor; a slow answer comes into the open one
      if (asked.newFor !== undefined) {
        await Promise.race([
          freeTitle(client, asked.title, asked.newFor),
          new Promise((resolve) => setTimeout(resolve, TITLE_WAIT_MS)),
        ]);
        if (number !== asks.current) return null;
      }
      return new Promise<ProfileNames | null>((resolve) => setRequest({ ...asked, resolve }));
    },
    [client],
  );

  const settle = (names: ProfileNames | null) => {
    request?.resolve(names);
    setRequest(undefined);
    reset();
  };

  const cancel = () => {
    if (!busy) settle(null);
  };

  const dialog = (
    <Modal
      opened={request !== undefined}
      onClose={cancel}
      title={request?.heading}
    >
      {request && (
        <NameForm
          request={request}
          busy={busy}
          problem={problem}
          onSubmit={submit}
          onCancel={cancel}
        />
      )}
    </Modal>
  );

  return { ask, dialog };
}

function NameForm({
  request,
  busy,
  problem,
  onSubmit,
  onCancel,
}: {
  request: NameRequest;
  busy: boolean;
  problem: string | undefined;
  onSubmit: (names: ProfileNames) => void;
  onCancel: () => void;
}) {
  const { tr } = useProfileT();
  const { manages } = useCompany();
  const hasEmployees = useHasEmployees();
  const [employeeId, setEmployeeId] = useState(request.employeeId ?? null);
  const [typed, setTyped] = useState<string>();
  const [project, setProject] = useState(request.project ?? "");
  const selected = useRef(false);
  const asksEmployee = request.employeeId !== undefined && hasEmployees !== false;
  const [focusEmployee] = useState(asksEmployee && employeeId === null && request.startsWithEmployee === true);
  const { newFor } = request;
  const { data: free } = useQuery({
    ...freeTitleQuery(request.title, request.employeeId === undefined ? (newFor ?? null) : employeeId),
    enabled: newFor !== undefined,
    placeholderData: keepPreviousData,
  });
  // A copy made before may have left one in the cache, which is not for renaming
  const title = typed ?? (newFor === undefined ? undefined : free) ?? request.title;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim() && !busy) {
          onSubmit({
            title: title.trim(),
            project: project.trim(),
            employeeId: asksEmployee ? employeeId : (employeeId ?? undefined),
          });
        }
      }}
    >
      <Stack gap="sm">
        {asksEmployee && (
          <EmployeeSelect
            data-autofocus={focusEmployee || undefined}
            label={tr("company.employee")}
            value={employeeId}
            onChange={setEmployeeId}
          />
        )}
        <TextInput
          data-autofocus={!focusEmployee || undefined}
          label={tr("profiles.titleLabel")}
          value={title}
          onChange={(event) => setTyped(event.currentTarget.value)}
          // The suggested title is selected once, so typing replaces it
          onFocus={(event) => {
            if (!selected.current) event.currentTarget.select();
            selected.current = true;
          }}
          maxLength={titleSchema.maxLength}
        />
        {request.project !== undefined && (
          <TextInput
            label={tr(manages ? "company.client.label" : "profiles.projectLabel")}
            description={tr("profiles.projectHint")}
            value={project}
            onChange={(event) => setProject(event.currentTarget.value)}
            maxLength={projectSchema.maxLength}
          />
        )}
        {problem && <Alert color="yellow">{problem}</Alert>}
      </Stack>
      <Group justify="flex-end" mt="md" gap="xs">
        <Button variant="default" onClick={onCancel} disabled={busy}>
          {tr("profiles.cancel")}
        </Button>
        <Button type="submit" disabled={!title.trim()} loading={busy}>
          {request.confirm}
        </Button>
      </Group>
    </form>
  );
}
