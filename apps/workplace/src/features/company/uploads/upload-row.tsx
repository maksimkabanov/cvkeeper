import { memo } from "react";
import { Alert, Button, Card, Checkbox, Group, SegmentedControl, Stack, Text, TextInput } from "@mantine/core";
import { ProfileDataService } from "@repo/api-client";
import { PagedSelect } from "../../lists/paged-select";
import { useProfileT } from "../../profile-data/i18n";
import { EmployeeSelect } from "../employee-select";
import { EMPLOYEE_NAME_MAX_LENGTH } from "../employees";
import type { Employee } from "../use-company";
import { isReady, newPerson, type Choice, type Decision, type Replaced, type Upload } from "./decisions";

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
  const { person, several, match, sameAs, needsCheck, replaces, shared } = decision;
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
          {match && !isNew && (
            <Text size="sm" className="wrap-anywhere">
              {match.file === undefined
                ? tr(`company.uploads.match.${match.by}`)
                : tr(`company.uploads.matchFile.${match.by}`, { file: match.file })}
            </Text>
          )}
          {match?.by === "name" && !isNew && (
            <Checkbox
              label={tr("company.uploads.samePerson")}
              checked={!needsCheck}
              onChange={(event) =>
                onChange(id, event.currentTarget.checked ? { person } : { person: undefined, sameAs: undefined })
              }
            />
          )}
          {sameAs !== undefined && isNew && (
            <Group gap="xs">
              <Text size="sm" className="wrap-anywhere">
                {tr(`company.uploads.sameAs.${sameAs.by}`, { file: sameAs.file })}
              </Text>
              {sameAs.by === "name" && (
                <Checkbox
                  label={tr("company.uploads.samePerson")}
                  checked={!needsCheck}
                  onChange={(event) => onChange(id, { sameAs: event.currentTarget.checked ? sameAs.id : undefined })}
                />
              )}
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

/** Adds a profile to those the employee has, or puts the document into one of them. */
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
  const add = tr("company.uploads.add");
  const titleOf = ({ title, project }: Replaced) =>
    tr("company.uploads.replace", { title: [title, project].filter(Boolean).join(" · ") });
  return (
    <PagedSelect<Replaced>
      label={tr("company.uploads.what")}
      description={value ? tr("company.uploads.replaceHint") : tr("company.employees.profiles", { count })}
      placeholder={add}
      nobody={add}
      value={value}
      onChange={(chosen) =>
        onChange(chosen ? { id: chosen.id, title: chosen.title, project: chosen.project, updatedAt: chosen.updatedAt } : undefined)
      }
      labelOf={titleOf}
      renderItem={titleOf}
      disabled={busy}
      // Asked for anew with every opening: the version that is chosen must be the latest one
      keyOf={(search) => ["profiles", { employeeId, search }]}
      fetchPage={(search, cursor, signal) =>
        ProfileDataService.profileDataControllerFindPage(undefined, cursor, search, undefined, undefined, employeeId, undefined, undefined, signal)
      }
      notFound={tr("resumeEditor.noProfileMatch")}
    />
  );
}
