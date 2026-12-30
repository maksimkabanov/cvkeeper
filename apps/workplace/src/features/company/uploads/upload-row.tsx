import { memo, useState } from "react";
import { Alert, Button, Card, Checkbox, Group, SegmentedControl, Select, Stack, Text, TextInput } from "@mantine/core";
import { ProfileDataService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import type { ProfileDataSummary } from "../../profile-data/model/types";
import { EmployeeSelect } from "../employee-select";
import { EMPLOYEE_NAME_MAX_LENGTH } from "../employees";
import type { Employee } from "../use-company";
import { isReady, newPerson, type Choice, type Decision, type Upload } from "./decisions";

/** The option that replaces nothing. */
const ADD = "";

type Props = {
  upload: Upload;
  decision: Decision;
  /** The chosen one, once they are known. */
  employee: Employee | undefined;
  /** There is somebody to choose. */
  hasEmployees: boolean;
  busy: boolean;
  problem: string | undefined;
  onChange: (id: string, change: Choice) => void;
  onConfirm: (id: string) => void;
  onLeaveOut: (upload: Upload) => void;
};

/** One file that was read: whose resume it is and what to do with it. */
export const UploadRow = memo(function UploadRow({
  upload,
  decision,
  employee,
  hasEmployees,
  busy,
  problem,
  onChange,
  onConfirm,
  onLeaveOut,
}: Props) {
  const { tr, locale } = useProfileT();
  const { id, fileName, name, email, label, keptUntil } = upload;
  const { person, several, sameAs, replaces, shared } = decision;
  const isNew = "newName" in person;
  return (
    <Card component="li" withBorder radius="lg" padding="md">
      <fieldset disabled={busy} className="m-0 min-w-0 border-0 p-0" aria-label={fileName}>
        <Stack gap="sm">
          <div className="wrap-anywhere">
            <Text fw={600}>{fileName}</Text>
            <Text size="sm" c="dimmed">
              {[name, label, email].filter(Boolean).join(" · ") || tr("company.uploads.noName")}
            </Text>
          </div>
          {hasEmployees && (
            <SegmentedControl
              fullWidth
              disabled={busy}
              aria-label={tr("company.uploads.whose")}
              value={isNew ? "new" : "existing"}
              onChange={(kind) =>
                onChange(id, {
                  person: kind === "new" ? newPerson(upload) : { employeeId: null },
                  replaces: undefined,
                })
              }
              data={[
                { value: "existing", label: tr("company.employee") },
                { value: "new", label: tr("company.uploads.newEmployee") },
              ]}
            />
          )}
          {isNew ? (
            <TextInput
              label={tr("company.employees.name")}
              value={person.newName}
              onChange={(event) => onChange(id, { person: { newName: event.currentTarget.value } })}
              maxLength={EMPLOYEE_NAME_MAX_LENGTH}
              autoComplete="off"
            />
          ) : (
            <EmployeeSelect
              known={employee && [employee]}
              label={tr("company.employee")}
              description={several ? tr("company.uploads.several") : undefined}
              value={person.employeeId}
              onChange={(employeeId) => onChange(id, { person: { employeeId }, replaces: undefined })}
              disabled={busy}
            />
          )}
          {sameAs !== undefined && isNew && (
            <Group gap="xs">
              <Text size="sm" className="wrap-anywhere">
                {tr("company.uploads.sameAs", { file: sameAs })}
              </Text>
              <Button
                variant="subtle"
                size="compact-sm"
                className="pointer-coarse:min-h-10"
                onClick={() => onChange(id, { person: { newName: person.newName } })}
              >
                {tr("company.uploads.notSame")}
              </Button>
            </Group>
          )}
          {!isNew && person.employeeId !== null && employee && employee.profiles > 0 && (
            <ReplaceSelect
              key={person.employeeId}
              employeeId={person.employeeId}
              count={employee.profiles}
              value={replaces}
              busy={busy}
              onChange={(chosen) => onChange(id, { replaces: chosen })}
            />
          )}
          {!replaces && (
            <Checkbox
              label={tr("company.uploads.shared")}
              checked={shared}
              onChange={(event) => onChange(id, { shared: event.currentTarget.checked })}
            />
          )}
          {problem && (
            <Alert color="yellow" role="alert">
              {problem}
            </Alert>
          )}
          <Group justify="space-between" gap="xs">
            <Text size="xs" c="dimmed">
              {keptUntil &&
                tr("company.uploads.keptUntil", {
                  date: new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(keptUntil)),
                })}
            </Text>
            <Group gap="xs" className="max-md:w-full">
              <Button variant="default" className="max-md:flex-1" onClick={() => onLeaveOut(upload)}>
                {tr("company.uploads.leaveOut")}
              </Button>
              <Button className="max-md:flex-1" disabled={busy || !isReady(decision)} onClick={() => onConfirm(id)}>
                {tr(replaces ? "profileReplace.replace" : "company.uploads.create")}
              </Button>
            </Group>
          </Group>
        </Stack>
      </fieldset>
    </Card>
  );
});

/** Adds a profile to those the employee has, or puts the document into one of them. They load when the list opens. */
function ReplaceSelect({
  employeeId,
  count,
  value,
  busy,
  onChange,
}: {
  employeeId: string;
  count: number;
  value: Decision["replaces"];
  busy: boolean;
  onChange: (replaces: Decision["replaces"]) => void;
}) {
  const { tr } = useProfileT();
  const [profiles, setProfiles] = useState<ProfileDataSummary[]>();
  const [failed, setFailed] = useState(false);

  // Anew each time: the version that is chosen must be the latest one
  const load = async () => {
    setFailed(false);
    try {
      const { items } = await ProfileDataService.profileDataControllerFindPage(
        100,
        undefined,
        undefined,
        "updated_desc",
        undefined,
        employeeId,
      );
      setProfiles(items);
    } catch {
      setFailed(true);
    }
  };

  const titleOf = ({ title, project }: Pick<ProfileDataSummary, "title" | "project">) =>
    tr("company.uploads.replace", { title: [title, project].filter(Boolean).join(" · ") });
  const options = (profiles ?? []).map((profile) => ({ value: profile.id, label: titleOf(profile) }));
  if (value && !options.some((option) => option.value === value.id)) {
    options.push({ value: value.id, label: titleOf({ title: value.title, project: "" }) });
  }
  return (
    <Select
      label={tr("company.uploads.what")}
      description={value ? tr("company.uploads.replaceHint") : tr("company.employees.profiles", { count })}
      error={failed && tr("profiles.errorGeneric")}
      data={[{ value: ADD, label: tr("company.uploads.add") }, ...options]}
      value={value?.id ?? ADD}
      allowDeselect={false}
      disabled={busy}
      onDropdownOpen={() => void load()}
      onChange={(id) => {
        const chosen = profiles?.find((profile) => profile.id === id);
        onChange(chosen && { id: chosen.id, title: chosen.title, updatedAt: chosen.updatedAt });
      }}
    />
  );
}
