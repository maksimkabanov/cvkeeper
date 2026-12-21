import { useCallback, useRef, useState } from "react";
import { Alert, Button, Group, Modal, Stack, TextInput } from "@mantine/core";
import { usePlanOffer } from "../../plans/offer-context";
import { useProfileT } from "../i18n";
import { projectSchema, titleSchema } from "../model/schema";

export type ProfileNames = { title: string; project: string };

type NameRequest = {
  heading: string;
  confirm: string;
  title: string;
  /** Left out where the project is not asked for. */
  project?: string;
  /**
   * Uses the names while the dialog is still open. A returned text says why
   * they were refused: it is shown in the dialog, which stays open.
   */
  submit?: (names: ProfileNames) => Promise<string | undefined>;
};

type Pending = NameRequest & { resolve: (names: ProfileNames | null) => void };

/** Asks for the names of a profile in a dialog; resolves to `null` when cancelled. */
export function useNameDialog() {
  const { offering } = usePlanOffer();
  const [request, setRequest] = useState<Pending>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const ask = useCallback(
    (asked: NameRequest) =>
      new Promise<ProfileNames | null>((resolve) => setRequest({ ...asked, resolve })),
    [],
  );

  const settle = (names: ProfileNames | null) => {
    request?.resolve(names);
    setRequest(undefined);
    setProblem(undefined);
  };

  const cancel = () => {
    if (!busy) settle(null);
  };

  const submit = async (names: ProfileNames) => {
    if (!request?.submit) return settle(names);
    setBusy(true);
    setProblem(undefined);
    try {
      const refused = await request.submit(names);
      if (refused === undefined) settle(names);
      else setProblem(refused);
    } finally {
      setBusy(false);
    }
  };

  const dialog = (
    <Modal
      opened={request !== undefined}
      onClose={cancel}
      closeOnEscape={!offering}
      title={request?.heading}
    >
      {request && (
        <NameForm
          request={request}
          busy={busy}
          problem={problem}
          onSubmit={(names) => void submit(names)}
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
  const [title, setTitle] = useState(request.title);
  const [project, setProject] = useState(request.project ?? "");
  const selected = useRef(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim() && !busy) onSubmit({ title: title.trim(), project: project.trim() });
      }}
    >
      <Stack gap="sm">
        <TextInput
          data-autofocus
          label={tr("profiles.titleLabel")}
          value={title}
          onChange={(event) => setTitle(event.currentTarget.value)}
          // The suggested title is selected once, so typing replaces it
          onFocus={(event) => {
            if (!selected.current) event.currentTarget.select();
            selected.current = true;
          }}
          maxLength={titleSchema.maxLength}
        />
        {request.project !== undefined && (
          <TextInput
            label={tr("profiles.projectLabel")}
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
