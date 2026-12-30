import { useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Group, List, Paper, Stack, Text, TextInput, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
import { CompanyService } from "@repo/api-client";
import { statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { Modal } from "../windows/windows";
import { BrandForm } from "./brand-form";
import { CompanyLook } from "./company-look";
import type { Company, CompanyStatus } from "./use-company";

type Props = {
  status: CompanyStatus | undefined;
  onChanged: (company: Company) => void;
  /** The account turned out to have a company already, made in another tab. */
  onOutdated: () => void;
  /** Opens the form for a new company at once, for who has just got a plan for it. */
  startsCreating?: boolean;
};

/** The company of the user on the account page, or the way to make one; nothing while companies are off. */
export function CompanySection({ status, onChanged, onOutdated, startsCreating = false }: Props) {
  const { tr } = useProfileT();
  const [creating, setCreating] = useState(startsCreating);
  const { mutate: create, isPending: busy, isError: failed, reset } = useMutation({
    mutationFn: (name: string) => CompanyService.companiesControllerCreate({ name, accepted: true }),
    onSuccess: (created) => {
      setCreating(false);
      onChanged(created);
      notifications.show({ color: "green", message: tr("company.created", { name: created.name }) });
    },
    onError: (error) => {
      if (statusOf(error) !== 409) return;
      setCreating(false);
      onOutdated();
      notifications.show({ color: "yellow", message: tr("company.exists") });
    },
  });
  const close = () => {
    setCreating(false);
    reset();
  };
  if (!status?.enabled) return null;
  const { company } = status;

  return (
    <Paper withBorder radius="lg" p="md">
      <Stack gap="sm" align="flex-start">
        <Title order={2} size="h4">{tr("company.title")}</Title>
        {!company ? (
          <>
            <Text size="sm">{tr("company.offer")}</Text>
            <Button variant="default" onClick={() => setCreating(true)}>
              {tr("company.open")}
            </Button>
          </>
        ) : company.role === "OWNER" ? (
          <RenameForm company={company} onRenamed={onChanged} />
        ) : (
          <>
            <Text fw={600} className="break-words">{company.name}</Text>
            <Text size="sm">{tr(company.role ? "company.manager" : "company.member")}</Text>
          </>
        )}
        {company?.role && <BrandForm companyName={company.name} />}
        {company?.role === "OWNER" && <CompanyLook />}
      </Stack>
      <Modal
        opened={creating && !company}
        // It cannot be undone, so nobody leaves without learning how it ended
        onClose={() => !busy && close()}
        withCloseButton={!busy}
        title={tr("company.createTitle")}
      >
        <CreateForm busy={busy} failed={failed} onCancel={close} onCreate={create} />
      </Modal>
    </Paper>
  );
}

/** As the api allows. */
const NAME_MAX_LENGTH = 100;

function CreateForm({
  busy,
  failed,
  onCancel,
  onCreate,
}: {
  busy: boolean;
  failed: boolean;
  onCancel: () => void;
  onCreate: (name: string) => void;
}) {
  const { tr } = useProfileT();
  const [name, setName] = useState("");
  const [accepted, setAccepted] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onCreate(name.trim());
  };

  return (
    <form onSubmit={submit}>
      <Stack gap="md">
        <TextInput
          label={tr("company.name")}
          name="organization"
          autoComplete="organization"
          maxLength={NAME_MAX_LENGTH}
          data-autofocus
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <Alert color="yellow" title={tr("company.warning.title")}>
          <List size="sm" spacing={6} listStyleType="disc">
            {["profiles", "account", "plan", "delete"].map((key) => (
              <List.Item key={key}>{tr(`company.warning.${key}`)}</List.Item>
            ))}
          </List>
        </Alert>
        <Checkbox
          checked={accepted}
          onChange={(event) => setAccepted(event.currentTarget.checked)}
          label={tr("company.accept")}
        />
        {failed && <Alert color="red">{tr("company.createFailed")}</Alert>}
        <Group justify="flex-end">
          <Button variant="default" onClick={onCancel} disabled={busy}>
            {tr("company.cancel")}
          </Button>
          <Button type="submit" loading={busy} disabled={!name.trim() || !accepted}>
            {tr("company.create")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

function RenameForm({ company, onRenamed }: { company: Company; onRenamed: (company: Company) => void }) {
  const { tr } = useProfileT();
  const [name, setName] = useState(company.name);
  const next = name.trim();

  const { mutate: rename, isPending: busy, isError: failed } = useMutation({
    mutationFn: (sent: string) => CompanyService.companiesControllerRename({ name: sent }),
    onSuccess: (_, sent) => {
      onRenamed({ ...company, name: sent });
      notifications.show({ color: "green", message: tr("company.renamed") });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    rename(next);
  };

  return (
    <form onSubmit={submit} className="w-full">
      <Stack gap="sm">
        <Text size="sm">{tr("company.owner")}</Text>
        <TextInput
          label={tr("company.name")}
          name="organization"
          autoComplete="organization"
          maxLength={NAME_MAX_LENGTH}
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
          error={failed && tr("company.renameFailed")}
        />
        <Group>
          <Button type="submit" variant="default" loading={busy} disabled={!next || next === company.name}>
            {tr("company.rename")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
