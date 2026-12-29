import type { RefObject } from "react";
import { ActionIcon, Badge, Button, Group, Menu, TextInput, Tooltip } from "@mantine/core";
import {
  ChevronDown,
  CopyPlus,
  EyeOff,
  FileDown,
  Mail,
  MoreHorizontal,
  RotateCcw,
  Save,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { PickFile } from "../../components/pick-file";
import { EmployeeSelect } from "../company/employee-select";
import type { useCompany } from "../company/use-company";
import { useProfileT } from "../profile-data/i18n";
import { projectSchema, titleSchema } from "../profile-data/model/schema";
import { useJsonTools } from "../profile-json/use-json-tools";
import type { ProfileForm } from "./use-profile-form";

/** The title of the profile and, side by side from `lg`, what it is meant for and whose it is. */
export function EditorNames({
  form,
  titleInput,
  titleMissing,
  fixed,
  hidesNoProject,
  ofCompany,
  employees,
  onMakeEmployee,
  saving,
}: {
  form: ProfileForm;
  titleInput: RefObject<HTMLInputElement | null>;
  titleMissing: boolean;
  /** Nothing of it can be changed. */
  fixed: boolean;
  hidesNoProject: boolean;
  /** A manager sees it: the project is a client. */
  ofCompany: boolean;
  employees: ReturnType<typeof useCompany>["employees"] | undefined;
  /** Opens the window that makes an employee of whom the resume names. */
  onMakeEmployee: (() => void) | undefined;
  saving: boolean;
}) {
  const { tr } = useProfileT();
  const { title, setTitle, project, setProject, employeeId, setEmployeeId } = form;

  return (
    // The section column sticks right under this toolbar
    <div className="flex min-w-0 flex-1 flex-col lg:flex-row lg:items-center lg:gap-3">
      <TextInput
        ref={titleInput}
        value={title}
        onChange={(event) => setTitle(event.currentTarget.value)}
        maxLength={titleSchema.maxLength}
        variant="unstyled"
        size="lg"
        fw={600}
        placeholder={tr("profiles.titleLabel")}
        error={titleMissing ? tr("profileEditor.titleRequired") : undefined}
        aria-label={tr("profiles.titleLabel")}
        readOnly={fixed}
        // Wider than the others: it is what tells the profile
        className="lg:min-w-0 lg:flex-[2]"
        // The toolbar stays on the screen: no more of it than the text needs
        styles={{ input: { height: 32, minHeight: 32, textOverflow: "ellipsis" } }}
      />
      <div className={ofCompany ? "flex gap-2 lg:contents" : "contents"}>
        <TextInput
          // The names are of the company; an empty one says nothing to who cannot change it
          display={hidesNoProject && !project ? "none" : undefined}
          readOnly={fixed}
          value={project}
          onChange={(event) => setProject(event.currentTarget.value)}
          maxLength={projectSchema.maxLength}
          variant="unstyled"
          placeholder={tr(ofCompany ? "company.client.label" : "profiles.projectLabel")}
          aria-label={tr(ofCompany ? "company.client.label" : "profiles.projectLabel")}
          className={ofCompany ? "min-w-0 flex-1" : "lg:min-w-0 lg:flex-1"}
          styles={{
            input: { height: 26, minHeight: 26, textOverflow: "ellipsis", color: "var(--mantine-color-dimmed)" },
          }}
        />
        {Boolean(employees?.items.length) && (
          <EmployeeSelect
            value={employeeId}
            onChange={setEmployeeId}
            variant="unstyled"
            aria-label={tr("company.employee")}
            // The name needs the room of the usual arrow
            rightSection={<ChevronDown size={14} />}
            rightSectionWidth={18}
            className="min-w-0 flex-1"
            styles={{
              input: { height: 26, minHeight: 26, paddingRight: 20, color: "var(--mantine-color-dimmed)" },
            }}
          />
        )}
        {onMakeEmployee && employees && employeeId === null && (
          <ActionIcon
            variant="subtle"
            color="gray"
            onClick={onMakeEmployee}
            disabled={saving}
            aria-label={tr("company.fromProfile.title")}
            title={tr("company.fromProfile.title")}
            className="shrink-0 self-center pointer-coarse:size-10"
          >
            <UserPlus size={16} />
          </ActionIcon>
        )}
      </div>
    </div>
  );
}

/** From here on (Mantine's breakpoint) the toolbar has room for "Download PDF" in words; below it is an icon by the title. */
export const DOWNLOAD_FROM = "lg";

/** Tapped often on a phone. */
const TOUCH = "pointer-coarse:h-10";
const TOUCH_ICON = "pointer-coarse:size-10";
/** On phones the row has to fit in the toolbar (Mantine's `sm` is Tailwind's `md`). */
const NO_ICON = "max-md:[&_[data-position=left]]:hidden";

const STATES = {
  unsaved: "profileEditor.unsaved",
  saved: "profileEditor.allSaved",
  sent: "company.propose.state",
};

/** The state of the profile and what can be done with it. An action without a handler is not there or cannot be used now. */
export function EditorActions({
  state,
  proposes,
  jsonDirty,
  issues,
  saving,
  onSave,
  onSaveAsNew,
  canStore,
  onDownload,
  canDownload,
  downloading,
  onTailor,
  onWriteLetter,
  onPrintAnonymous,
  onImport,
  onExport,
  onDiscard,
}: {
  /** Undefined: nothing to say, of a copy the employee has not touched. */
  state: keyof typeof STATES | undefined;
  proposes: boolean;
  jsonDirty: boolean;
  /** How many fields are to be fixed. */
  issues: number;
  saving: boolean;
  onSave: (() => void) | undefined;
  onSaveAsNew: (() => void) | undefined;
  canStore: boolean;
  onDownload: (() => void) | undefined;
  canDownload: boolean;
  downloading: boolean;
  onTailor: (() => void) | undefined;
  onWriteLetter: (() => void) | undefined;
  onPrintAnonymous: (() => void) | undefined;
  onImport: (file: File) => Promise<void>;
  onExport: () => void;
  onDiscard: (() => void) | undefined;
}) {
  const { tr, locale } = useProfileT();
  const jsonTools = useJsonTools();
  const jsonText = jsonTools?.jsonTexts(locale);

  return (
    <Group gap={6} wrap="nowrap" ml="auto" className="min-w-0 max-w-full">
      {state && (
        <Badge
          color={state === "unsaved" ? "orange" : "green"}
          variant="light"
          // On phones "Save" says it too, by being there to press or not, and the row has no room for both
          visibleFrom={state === "sent" ? undefined : "xs"}
          className="min-w-0 shrink"
        >
          {tr(STATES[state])}
        </Badge>
      )}
      {/* Around the menu: a closed menu takes its items away, and the file chosen after that would be lost */}
      <PickFile onPick={onImport} accept={jsonTools?.JSON_FILES ?? ""}>
        {({ onClick: pickJson }) => (
          <Menu position="bottom-end" shadow="md">
            <Menu.Target>
              <ActionIcon variant="default" size="lg" aria-label={tr("profiles.actions")} className={TOUCH_ICON}>
                <MoreHorizontal size={16} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              {onWriteLetter && (
                <Menu.Item leftSection={<Mail size={14} />} onClick={onWriteLetter}>
                  {tr("letter.title")}
                </Menu.Item>
              )}
              {onPrintAnonymous && (
                <Menu.Item leftSection={<EyeOff size={14} />} onClick={onPrintAnonymous} disabled={jsonDirty}>
                  {tr("company.anonymous.open")}
                </Menu.Item>
              )}
              {jsonTools && (
                <>
                  <jsonTools.ImportItem onClick={pickJson} />
                  <jsonTools.ExportItem onClick={onExport} />
                </>
              )}
              <Menu.Item leftSection={<RotateCcw size={14} />} onClick={onDiscard} disabled={!onDiscard}>
                {tr("profileEditor.discard")}
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        )}
      </PickFile>
      {onTailor && (
        <Button
          variant="light"
          size="sm"
          leftSection={<Sparkles size={15} />}
          onClick={onTailor}
          aria-label={tr("tailor.title")}
          className={`min-w-0 ${TOUCH} ${NO_ICON}`}
        >
          {tr("tailor.short")}
        </Button>
      )}
      {onDownload && (
        <Tooltip label={jsonText?.("editor.finishFirst")} disabled={!jsonDirty}>
          <Button
            variant="default"
            size="sm"
            leftSection={<FileDown size={15} />}
            onClick={onDownload}
            disabled={!canDownload}
            loading={downloading}
            visibleFrom={DOWNLOAD_FROM}
          >
            {tr("resumeEditor.downloadPdf")}
          </Button>
        </Tooltip>
      )}
      <Group gap={1} wrap="nowrap" className="shrink-0">
        <Tooltip
          label={
            jsonDirty
              ? jsonText?.("editor.finishFirst")
              : issues > 0
                ? tr("profileEditor.fixIssues", { count: issues })
                : "⌘/Ctrl + S"
          }
        >
          <Button
            size="sm"
            leftSection={<Save size={15} />}
            onClick={onSave}
            disabled={!onSave}
            loading={saving}
            className={`${onSaveAsNew ? "rounded-r-none" : ""} ${TOUCH} ${NO_ICON}`}
          >
            {tr(proposes ? "company.propose.send" : "profiles.save")}
          </Button>
        </Tooltip>
        {onSaveAsNew && <Menu position="bottom-end" shadow="md">
          <Menu.Target>
            <ActionIcon
              // The main button only together with "Save"
              variant={onSave ? "filled" : "default"}
              h={36}
              w={28}
              miw={28}
              disabled={!canStore}
              aria-label={tr("profileEditor.saveOptions")}
              className="rounded-l-none pointer-coarse:h-10!"
            >
              <ChevronDown size={16} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item leftSection={<CopyPlus size={14} />} onClick={onSaveAsNew}>
              {tr("profileEditor.saveAsNew")}
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>}
      </Group>
    </Group>
  );
}
