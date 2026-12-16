import { useCallback, useRef, useState } from "react";
import { Button, Group, Modal, Stack, TextInput } from "@mantine/core";
import { useProfileT } from "../i18n";
import { projectSchema, titleSchema } from "../model/schema";

export type ProfileNames = { title: string; project: string };

type NameRequest = {
  heading: string;
  confirm: string;
  title: string;
  /** Left out where the project is not asked for. */
  project?: string;
};

type Pending = NameRequest & { resolve: (names: ProfileNames | null) => void };

/** Asks for the names of a profile in a dialog; resolves to `null` when cancelled. */
export function useNameDialog() {
  const [request, setRequest] = useState<Pending>();

  const ask = useCallback(
    (asked: NameRequest) =>
      new Promise<ProfileNames | null>((resolve) => setRequest({ ...asked, resolve })),
    [],
  );

  const settle = (names: ProfileNames | null) => {
    request?.resolve(names);
    setRequest(undefined);
  };

  const dialog = (
    <Modal opened={request !== undefined} onClose={() => settle(null)} title={request?.heading}>
      {request && <NameForm request={request} onSettle={settle} />}
    </Modal>
  );

  return { ask, dialog };
}

function NameForm({
  request,
  onSettle,
}: {
  request: NameRequest;
  onSettle: (names: ProfileNames | null) => void;
}) {
  const { tr } = useProfileT();
  const [title, setTitle] = useState(request.title);
  const [project, setProject] = useState(request.project ?? "");
  const selected = useRef(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim()) onSettle({ title: title.trim(), project: project.trim() });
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
      </Stack>
      <Group justify="flex-end" mt="md" gap="xs">
        <Button variant="default" onClick={() => onSettle(null)}>
          {tr("profiles.cancel")}
        </Button>
        <Button type="submit" disabled={!title.trim()}>
          {request.confirm}
        </Button>
      </Group>
    </form>
  );
}
