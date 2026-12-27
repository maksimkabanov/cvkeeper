import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ActionIcon,
  Alert,
  Anchor,
  Avatar,
  Button,
  Card,
  Center,
  Checkbox,
  Group,
  Loader,
  Menu,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
  Copy,
  Eye,
  FileDown,
  FileText,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Printer,
  Search,
  Share2,
  Sparkles,
  Star,
  Trash2,
  UserPlus,
} from "lucide-react";
import { ProfileDataService } from "@repo/api-client";
import { useAuth } from "../components/auth-guard";
import { PickFile } from "../components/pick-file";
import { EmployeeSelect } from "../features/company/employee-select";
import { EmployeeFromProfile, type Assigned } from "../features/company/from-profiles/employee-from-profile";
import { namesakeOf } from "../features/company/employees";
import { reviewPath } from "../features/company/revision-notice";
import { ShareWithEmployee, type Sharing } from "../features/company/share-with-employee";
import { TAILOR_MANY_ROUTE } from "../features/company/tailoring/route";
import { UPLOADS_ROUTE } from "../features/company/uploads/route";
import { useCompany } from "../features/company/use-company";
import { useEmployeeFilter } from "../features/company/use-employee-filter";
import { SelectButton } from "../features/lists/select-button";
import { boxOver, hiddenOf } from "../features/lists/selection";
import { SelectionBar } from "../features/lists/selection-bar";
import { usePageTitle } from "../features/page-title/use-page-title";
import { useSaveFile } from "../features/downloads/save-file-context";
import { useNameLimit } from "../features/name-limit/name-limit-context";
import { nameLimitOf, profileLimitOf, statusOf } from "../features/profile-data/api";
import { useNameDialog, type ProfileNames } from "../features/profile-data/components/name-dialog";
import { ProfileHeading } from "../features/profile-data/components/profile-heading";
import { usePdfImport } from "../features/profile-data/components/pdf-import";
import { usePlanOffer } from "../features/plans/offer-context";
import { useImportReport } from "../features/profile-data/components/resume-import";
import { LoadMore } from "../features/lists/load-more";
import { ListMenu } from "../features/profile-data/components/list-menu";
import { CHOICE_ICONS } from "../features/profile-data/components/choice-icons";
import { ChoiceWindow } from "../features/profile-data/components/choice-window";
import { ChoiceCard, GroupBox } from "../features/profile-data/components/profile-choice";
import { useProfileChoice } from "../features/profile-data/components/use-profile-choice";
import { NewProfileMenu } from "../features/profile-data/components/new-profile-menu";
import { useArrangedProfiles } from "../features/profile-data/components/use-arranged-profiles";
import { useProfileT } from "../features/profile-data/i18n";
import { OfferedSection } from "../features/company/offered-section";
import { groupKeyOf, groupsOf, MAIN_KEY } from "../features/profile-data/model/arrange";
import { choiceOf, fitting, hasWholeGroup, type ChoiceAction, type Employees } from "../features/profile-data/model/choice";
import { freeTitle, profileHeading } from "../features/profile-data/model/names";
import { asksForPdfImport, withoutPdfImport } from "../features/profile-data/model/pdf-request";
import { profileTeaser, summaryOf } from "../features/profile-data/model/summary";
import { titleForImport } from "../features/profile-data/model/transfer";
import { useJsonTools } from "../features/profile-json/use-json-tools";
import type { JsonResume, ProfileDataSummary } from "../features/profile-data/model/types";
import { SharedMark } from "../features/resume-links/components/shared-mark";
import { useResumeLinks } from "../features/resume-links/links-context";
import { useWaitingResults } from "../features/waiting-results/waiting-results-context";
import { useTailoringEnabled } from "../features/tailoring/use-tailoring-enabled";
import { useProfilePrint } from "../features/resumes/components/profile-print-dialog";
import { isInAppBrowser } from "../features/downloads/model/in-app-browser";
import { useSavedPdf } from "../features/resumes/components/use-saved-pdf";

function ProfileCard({
  profile,
  onOpen,
  onPrint,
  pdf,
  onExport,
  onPropose,
  onTailor,
  onMain,
  edit,
}: {
  profile: ProfileDataSummary;
  onOpen: () => void;
  onPrint: () => void;
  /** The PDF at once, for who has the editor to see it first; others look at it in the dialog. */
  pdf?: { onDownload: () => void; loading: boolean; disabled: boolean };
  /** As JSON, for who has the tools for it. */
  onExport?: () => void;
  /** For an employee the company lets propose changes. */
  onPropose?: () => void;
  /** Left out while tailoring is switched off, or not offered to an employee. */
  onTailor?: () => void;
  /** Marks it as main or takes that back, for managers of a company. */
  onMain?: () => void;
  /** Left out for who may only read it. */
  edit?: {
    onShare: () => void;
    onRename: () => void;
    onDuplicate: () => void;
    onDelete: () => void;
    /** Makes an employee of whom it names; left out when it has one. */
    onEmployee?: () => void;
    /** Asks what its employee may do with it; left out when it is of nobody. */
    onSharing?: () => void;
  };
}) {
  const { tr, locale } = useProfileT();
  const jsonTools = useJsonTools();
  const teaser = profileTeaser(profile);
  const { results } = useWaitingResults();
  const editsReady = results?.tailorings.some(({ status, profile: { id } }) => status === "DONE" && id === profile.id);
  const visible = profile.visibility === "SHARED_WITH_EMPLOYEE";
  const proposes = profile.employeeAccess === "EDIT";
  const updated = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(profile.updatedAt));

  return (
    <Card withBorder radius="lg" padding="lg" className="transition-shadow hover:shadow-md">
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
        >
          {profile.imageUrl ? (
            <Avatar src={profile.imageUrl} size={44} radius="md" className="shrink-0" />
          ) : (
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText className="size-5" />
            </div>
          )}
          <ProfileHeading profile={profile} size="lg" />
        </button>
        <SharedMark profileId={profile.id} />
        {onMain && (
          <ActionIcon
            variant="subtle"
            color="gray"
            onClick={onMain}
            aria-pressed={profile.isMain}
            aria-label={tr("company.main.mark")}
            title={tr(`company.main.${profile.isMain ? "remove" : "add"}`)}
            className="shrink-0 pointer-coarse:-m-1.5 pointer-coarse:size-10"
          >
            <Star size={18} className={profile.isMain ? "fill-amber-400 text-amber-600" : undefined} />
          </ActionIcon>
        )}
        {(edit || onPropose || onExport) && <Menu position="bottom-end" withinPortal shadow="md">
          <Menu.Target>
            <ActionIcon
              variant="subtle"
              color="gray"
              aria-label={tr("profiles.actions")}
              className="pointer-coarse:-m-1.5 pointer-coarse:size-10"
            >
              <MoreHorizontal size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {edit && (
              <>
                <Menu.Item leftSection={<Pencil size={14} />} onClick={edit.onRename}>
                  {tr("profiles.rename")}
                </Menu.Item>
                <Menu.Item leftSection={<Copy size={14} />} onClick={edit.onDuplicate}>
                  {tr("profiles.duplicate")}
                </Menu.Item>
              </>
            )}
            {onPropose && (
              <Menu.Item leftSection={<Pencil size={14} />} onClick={onPropose}>
                {tr("company.propose.open")}
              </Menu.Item>
            )}
            {onExport && jsonTools && <jsonTools.ExportItem onClick={onExport} />}
            {edit && (
              <>
                <Menu.Item leftSection={<Share2 size={14} />} onClick={edit.onShare}>
                  {tr("share.action")}
                </Menu.Item>
                {edit.onEmployee && (
                  <Menu.Item leftSection={<UserPlus size={14} />} onClick={edit.onEmployee}>
                    {tr("company.fromProfile.open")}
                  </Menu.Item>
                )}
                {edit.onSharing && (
                  <Menu.Item leftSection={<Eye size={14} />} onClick={edit.onSharing} maw={320} className="wrap-anywhere">
                    {tr("company.sharing.open", { name: profile.employee?.fullName ?? "" })}
                  </Menu.Item>
                )}
              </>
            )}
            {onTailor && (
              <Menu.Item leftSection={<Sparkles size={14} />} onClick={onTailor}>
                {tr("tailor.title")}
              </Menu.Item>
            )}
            {onTailor && edit && (
              <Menu.Item leftSection={<Mail size={14} />} component={Link} to={`/profiles/${profile.id}/letter`}>
                {tr("letter.title")}
              </Menu.Item>
            )}
            {edit && (
              <>
                <Menu.Divider />
                <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={edit.onDelete}>
                  {tr("profiles.delete")}
                </Menu.Item>
              </>
            )}
          </Menu.Dropdown>
        </Menu>}
      </Group>

      <Text size="sm" mt="md" lineClamp={2} c={teaser ? undefined : "dimmed"} className="wrap-anywhere">
        {teaser ?? tr("profiles.noSummary")}
      </Text>
      <Group justify="space-between" gap="sm" mt="auto" pt="sm">
        <div className="min-w-0">
          {onTailor && editsReady && (
            <Anchor component={Link} to={`/profiles/${profile.id}/tailor`} size="sm" fw={600} className="block pointer-coarse:py-2">
              {tr("waitingResults.mark")}
            </Anchor>
          )}
          {edit?.onSharing && profile.hasRevision && (
            <Anchor component={Link} to={reviewPath(profile.id)} size="sm" fw={600} className="pointer-coarse:py-2">
              {tr("company.revision.mark")}
            </Anchor>
          )}
          {edit && visible && (
            <Text size="xs" className="flex items-center gap-1">
              <Eye size={12} aria-hidden className="shrink-0" />
              {tr(`company.sharing.${proposes ? "markProposes" : "mark"}`)}
            </Text>
          )}
          {!edit && profile.hasRevision && <Text size="xs">{tr("company.propose.waiting")}</Text>}
          <Text size="xs" c="dimmed">
            {tr("profiles.updated", { date: updated })}
          </Text>
        </div>
        {pdf ? (
          <Button
            size="xs"
            variant="default"
            leftSection={<FileDown size={14} />}
            onClick={pdf.onDownload}
            loading={pdf.loading}
            disabled={pdf.disabled}
            className="shrink-0"
          >
            {tr("resumeEditor.downloadPdf")}
          </Button>
        ) : (
          <Button size="xs" variant="default" leftSection={<Printer size={14} />} onClick={onPrint}>
            {tr("print.open")}
          </Button>
        )}
      </Group>
    </Card>
  );
}

/** One way to make the first profile, in the panel of an empty list. */
function StartOption({
  icon,
  title,
  text,
  loading = false,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  loading?: boolean;
  onClick: () => void;
}) {
  return (
    <UnstyledButton
      onClick={onClick}
      disabled={loading}
      className="flex h-full items-start gap-3 rounded-xl border border-border p-4 text-left transition-colors hover:bg-muted"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {loading ? <Loader size={16} /> : icon}
      </span>
      <span className="min-w-0">
        <Text span display="block" fw={600}>
          {title}
        </Text>
        <Text span display="block" size="sm" c="dimmed">
          {text}
        </Text>
      </span>
    </UnstyledButton>
  );
}

/** So few profiles are seen at a glance, without a search. */
const SEARCH_FROM = 5;
/** As the api allows. */
const SEARCH_MAX_LENGTH = 200;

export function ProfilesPage() {
  const { tr, locale } = useProfileT();
  const { saveFile } = useSaveFile();
  const { person } = useAuth();
  usePageTitle(tr("workplace.profiles.title"));
  const navigate = useNavigate();
  const { ask: askNames, dialog: nameDialog } = useNameDialog();
  const jsonTools = useJsonTools();
  const jsonText = jsonTools?.jsonTexts(locale);
  const showReport = useImportReport();
  const { offerPlans } = usePlanOffer();
  const { tellNameLimit } = useNameLimit();
  const { manages, mayEdit, onlyReads, employees } = useCompany();
  const filter = useEmployeeFilter();
  const [typed, setTyped] = useState("");
  const [query] = useDebouncedValue(typed.trim(), 300);
  const { list, arrangement, arrange, rearranged } = useArrangedProfiles({ ...filter, search: query });
  const print = useProfilePrint();
  const savedPdf = useSavedPdf();
  const { share, latestLinks, reload: reloadLinks } = useResumeLinks();
  const profiles = list.items;
  const tailoring = useTailoringEnabled(
    // An employee only where they may propose changes
    profiles?.find(({ employeeAccess }) => mayEdit || employeeAccess === "EDIT")?.id,
  );
  /** The search field stays once it is there: what it finds may be few, and it must keep the focus. */
  const [searchable, setSearchable] = useState(false);
  if (!searchable && profiles && (list.hasMore || profiles.length > SEARCH_FROM)) setSearchable(true);
  // Only a failed first page replaces the list; a later one fails at its end.
  const failed = list.failed && profiles === undefined;

  const fail = () =>
    notifications.show({ color: "red", message: tr("profiles.errorGeneric") });

  /** A profile was not added: the account is at a limit, or it failed. Tells it and returns the reason. */
  const failToAdd = (error: unknown): string => {
    const names = nameLimitOf(error);
    if (names !== undefined) return tellNameLimit(names, "save");
    const limit = profileLimitOf(error);
    if (limit === undefined) {
      fail();
      return tr("profiles.errorGeneric");
    }
    const reason = tr("profiles.limitReached", { limit });
    offerPlans("PROFILES", reason);
    return reason;
  };

  const store = async ({ title, project, employeeId }: ProfileNames, content: JsonResume, search = "") => {
    const created = await ProfileDataService.profileDataControllerCreate({
      title,
      project,
      content,
      employeeId,
    });
    navigate({ pathname: `/profiles/${created.id}`, search });
  };

  const create = async (names: ProfileNames, content: JsonResume = {}) => {
    try {
      // From scratch: the guide leads through it, also after a reload
      await store(names, content, "?guide=basics");
      return true;
    } catch (error) {
      failToAdd(error);
      return false;
    }
  };

  /** The titles loaded so far: of a person, limited to a few profiles, all of them; in a company of one employee. */
  const titlesOf = (employeeId: string | null | undefined) =>
    (profiles ?? [])
      .filter(({ employee }) => (employee?.id ?? null) === (employeeId ?? null))
      .map(({ title }) => title);
  // In a company the employee names the profile, so the title is only filled in
  const defaultTitle = tr(manages ? "company.profileTitle" : "profiles.defaultTitle");
  const titleFor = (employeeId: string | null) => freeTitle(defaultTitle, titlesOf(employeeId));
  const chosen = filter.employeeId ?? null;

  const choice = useProfileChoice({
    allowed: (action) => {
      const { company, readers } = choiceOf(action);
      return company ? manages : mayEdit || readers === true;
    },
    loadUntil: list.loadUntil,
    onFail: fail,
  });
  /** The action that goes on in a window over the list, and the profiles it is done with. */
  const [goingOn, setGoingOn] = useState<{ action: ChoiceAction; profileIds: string[] }>();
  const [sending, setSending] = useState(false);
  /** Whose resumes the list has shown, also those that another filter hides now. */
  const [employeeOf, setEmployeeOf] = useState<Employees>(new Map());
  useEffect(() => {
    if (!profiles) return;
    setEmployeeOf((known) => new Map([...known, ...profiles.map(({ id, employee }) => [id, employee?.id] as const)]));
  }, [profiles]);
  const single = profiles?.length === 1 && !list.hasMore && !filter.employeeId && !query;
  /** The most used first: only some have a button of their own in the bar. */
  const actions: ChoiceAction[] = [
    // The browser of an app could not save the file
    ...(!single && !isInAppBrowser(navigator.userAgent) ? (["pdfs"] as const) : []),
    // One profile gets its look in the editor
    ...(mayEdit && !single ? (["look"] as const) : []),
    ...(manages && tailoring ? (["tailor"] as const) : []),
    ...(manages ? (["offer", "copies", "sharing", "employees"] as const) : []),
    ...(mayEdit ? (["replace"] as const) : []),
  ];
  const goOn = (action: ChoiceAction) => {
    const profileIds = fitting(action, choice.chosen, employeeOf);
    if (choiceOf(action).page) choice.goOn(action, profileIds);
    else if (action === "pdfs") void savedPdf.downloadAll(profileIds, choice.cancel);
    else setGoingOn({ action, profileIds });
  };
  const { asked } = choice;
  const barActions = (asked && actions.includes(asked) ? [asked, ...actions.filter((one) => one !== asked)] : actions).map(
    (action) => {
      const { title, max } = choiceOf(action);
      const Icon = CHOICE_ICONS[action];
      return {
        key: action,
        label: tr(title),
        icon: <Icon size={16} />,
        fits: fitting(action, choice.chosen, employeeOf).length,
        max,
        onStart: () => goOn(action),
      };
    },
  );
  const toggleChoice = () => {
    if (choice.choosing) return choice.cancel();
    // It is still open after "back" of the browser
    setGoingOn(undefined);
    // Nothing to choose from one profile
    choice.start(single ? profiles.map(({ id }) => id) : []);
  };

  /** Whose resume the PDF is; undefined until it is chosen. */
  const [chosenForPdf, setChosenForPdf] = useState<string | null>();
  const ofPdf = chosenForPdf === undefined ? chosen : chosenForPdf;

  const pdf = usePdfImport({
    suggestedTitle: titleFor(ofPdf),
    employeeField: employees && employees.items.length > 0 && (
      <EmployeeSelect
        label={tr("company.employee")}
        description={tr("company.employees.fromResume")}
        value={ofPdf}
        onChange={setChosenForPdf}
      />
    ),
    onCreate: (title, content) =>
      store(
        {
          title,
          project: "",
          employeeId: ofPdf ?? namesakeOf(employees?.items ?? [], content.basics?.name)?.id,
        },
        content,
      ),
  });

  // The site's "Fill in from your PDF" opens the dialog once, when it can open
  const [search, setSearch] = useSearchParams();
  const pdfRequested = asksForPdfImport(search);
  const pdfAction = mayEdit ? pdf.action : undefined;
  const pdfRequestTaken = useRef(false);
  useEffect(() => {
    if (pdfRequested && !mayEdit) return setSearch(withoutPdfImport, { replace: true });
    if (!pdfRequested || !pdfAction || pdfAction.loading || pdfRequestTaken.current) return;
    pdfRequestTaken.current = true;
    setSearch(withoutPdfImport, { replace: true });
    pdfAction.open();
  }, [pdfRequested, pdfAction, mayEdit, setSearch]);

  /** A person starts at once, with what the sign-up has told; in a company one first chooses whose resume it is. */
  const [starting, setStarting] = useState(false);
  const onNew = async () => {
    if (starting) return;
    if (!manages) {
      setStarting(true);
      const { name, email } = person;
      await create({ title: titleFor(null), project: "" }, { basics: { name, email } });
      setStarting(false);
      return;
    }
    const names = await askNames({
      heading: tr("profiles.newTitle"),
      confirm: tr("profiles.create"),
      title: titleFor(chosen),
      titleFor,
      employeeId: chosen,
    });
    if (!names) return;
    const employee = employees?.items.find(({ id }) => id === names.employeeId);
    await create(names, employee && { basics: { name: employee.fullName } });
  };

  const onImport = async (file: File) => {
    const imported = await jsonTools?.readJsonFile(file, locale);
    if (!imported) return;
    const names = await askNames({
      heading: tr("profiles.importTitle"),
      confirm: tr("profiles.importConfirm"),
      title: titleForImport(file.name, defaultTitle),
      project: "",
      employeeId: chosen ?? namesakeOf(employees?.items ?? [], imported.content.basics?.name)?.id ?? null,
      // In the open dialog, so that a refusal does not cost the user the names and the choice of the file
      submit: async (names) => {
        try {
          await store(names, imported.content);
          return undefined;
        } catch (error) {
          return failToAdd(error);
        }
      },
    });
    if (names) showReport(imported);
  };

  /**
   * Shows a changed or a new profile. One that goes to another group may belong
   * to a page that is not loaded, and the last group here would look whole: the
   * list is loaded anew then.
   */
  const updateList = (
    before: ProfileDataSummary | undefined,
    after: ProfileDataSummary,
    change: (items: ProfileDataSummary[]) => ProfileDataSummary[],
  ) => {
    const { group } = arrangement;
    const moves = group && (!before || groupKeyOf(before, group) !== groupKeyOf(after, group));
    if (moves && list.hasMore) list.reload();
    else list.update(change);
  };

  const onRename = async (profile: ProfileDataSummary) => {
    const names = await askNames({
      heading: tr("profiles.renameTitle"),
      confirm: tr("profiles.save"),
      title: profile.title,
      project: profile.project,
      employeeId: profile.employee?.id ?? null,
    });
    if (
      !names ||
      (names.title === profile.title &&
        names.project === profile.project &&
        (names.employeeId ?? null) === (profile.employee?.id ?? null))
    ) {
      return;
    }
    try {
      const updated = await ProfileDataService.profileDataControllerUpdate(profile.id, names);
      const renamed = summaryOf(updated, employees?.items);
      updateList(profile, renamed, (items) =>
        items
          .map((item) =>
            item.id === updated.id
              ? // What the employee proposes stays while the profile is theirs
                { ...renamed, hasRevision: item.hasRevision && item.employee?.id === renamed.employee?.id }
              : item,
          )
          // Given to another employee, it leaves the list of this one
          .filter(({ employee }) => !filter.employeeId || employee?.id === filter.employeeId),
      );
    } catch {
      fail();
    }
  };

  const onDuplicate = async (profile: ProfileDataSummary) => {
    const names = await askNames({
      heading: tr("profiles.duplicateTitle"),
      confirm: tr("profiles.create"),
      title: freeTitle(profile.title, titlesOf(profile.employee?.id)),
      // A copy is usually made for another vacancy
      project: "",
    });
    if (!names) return;
    try {
      const copy = await ProfileDataService.profileDataControllerDuplicate(profile.id, names);
      const added = summaryOf(copy, employees?.items);
      updateList(undefined, added, (items) => [added, ...items]);
      notifications.show({ color: "green", message: tr("profiles.duplicated", { title: copy.title }) });
    } catch (error) {
      failToAdd(error);
    }
  };

  /** The profile whose sharing with its employee is being chosen. */
  const [sharingOf, setSharingOf] = useState<ProfileDataSummary>();
  const setSharing = async ({ id, employee, updatedAt }: ProfileDataSummary, sharing: Sharing) => {
    if (!employee) return;
    try {
      const updated = await ProfileDataService.profileDataControllerUpdate(id, {
        employeeId: employee.id,
        ...sharing,
        // It may be of somebody else by now, and would go back to this employee
        updatedAt,
      });
      const { visibility, employeeAccess } = updated;
      const shown = { visibility, employeeAccess, updatedAt: updated.updatedAt };
      list.update((items) => items.map((item) => (item.id === id ? { ...item, ...shown } : item)));
      const done = visibility === "INTERNAL" ? "stopped" : employeeAccess === "EDIT" ? "doneProposes" : "done";
      notifications.show({ color: "green", message: tr(`company.sharing.${done}`, { name: employee.fullName }) });
    } catch (error) {
      if (statusOf(error) !== 409) return fail();
      list.reload();
      notifications.show({ color: "yellow", message: tr("company.sharing.changed") });
    }
  };

  /** The profile whose employee is being made of it. */
  const [withoutEmployee, setWithoutEmployee] = useState<ProfileDataSummary>();
  const onAssigned = (profile: ProfileDataSummary, { employee, before, updatedAt }: Assigned) => {
    // Somebody has changed more than what the card shows
    if (before !== profile.updatedAt) return list.reload();
    const after = { ...profile, employee, updatedAt, visibility: "INTERNAL", employeeAccess: "READ" } as const;
    updateList(profile, after, (items) => items.map((item) => (item.id === profile.id ? after : item)));
  };

  const onMain = async (profile: ProfileDataSummary) => {
    const { id, isMain } = profile;
    try {
      await ProfileDataService.profileDataControllerMarkMain(id, { isMain: !isMain });
      const marked = { ...profile, isMain: !isMain };
      updateList(profile, marked, (items) => items.map((item) => (item.id === id ? { ...item, isMain: !isMain } : item)));
    } catch {
      fail();
    }
  };

  /** What a question calls a profile: in a company many have the same title. */
  const nameOf = (profile: ProfileDataSummary) => {
    const { main } = profileHeading(profile, manages ? "COMPANY" : "PERSONAL");
    return main === profile.title ? main : `${main} · ${profile.title}`;
  };

  const onDelete = async (profile: ProfileDataSummary) => {
    const { items: links } = await latestLinks();
    modals.openConfirmModal({
      title: tr("profiles.deleteTitle"),
      children: (
        <Stack gap="sm">
          <Text size="sm">{tr("profiles.deleteText", { title: nameOf(profile) })}</Text>
          {links.some(({ profileDataId }) => profileDataId === profile.id) && (
            <Alert color="yellow">{tr("share.deleteProfile")}</Alert>
          )}
        </Stack>
      ),
      labels: { confirm: tr("profiles.delete"), cancel: tr("profiles.cancel") },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await ProfileDataService.profileDataControllerRemove(profile.id);
          list.update((items) => items.filter((item) => item.id !== profile.id));
          reloadLinks();
        } catch {
          fail();
        }
      },
    });
  };

  /** The list has no documents: the whole record is loaded to export it. */
  const onExport = async (profile: ProfileDataSummary) => {
    if (!jsonTools) return;
    try {
      const record = await ProfileDataService.profileDataControllerFindOne(profile.id);
      saveFile(await jsonTools.exportedFile(record.title, record.content as JsonResume));
    } catch {
      fail();
    }
  };

  const card = (profile: ProfileDataSummary) => (
    <ProfileCard
      key={profile.id}
      profile={profile}
      onOpen={() =>
        mayEdit || profile.employeeAccess === "EDIT" ? navigate(`/profiles/${profile.id}`) : print.open(profile.id)
      }
      onPropose={
        onlyReads && profile.employeeAccess === "EDIT" ? () => navigate(`/profiles/${profile.id}`) : undefined
      }
      onTailor={
        tailoring && (mayEdit || profile.employeeAccess === "EDIT")
          ? () => navigate(`/profiles/${profile.id}/tailor`)
          : undefined
      }
      onPrint={() => print.open(profile.id)}
      onMain={manages ? () => void onMain(profile) : undefined}
      pdf={
        mayEdit
          ? {
              onDownload: () => void savedPdf.download(profile.id),
              loading: savedPdf.current === profile.id,
              disabled: savedPdf.busy,
            }
          : undefined
      }
      onExport={jsonTools ? () => void onExport(profile) : undefined}
      edit={
        mayEdit
          ? {
              onShare: () => share({ profileId: profile.id }),
              onRename: () => void onRename(profile),
              onDuplicate: () => void onDuplicate(profile),
              onDelete: () => void onDelete(profile),
              onEmployee: manages && employees && !profile.employee ? () => setWithoutEmployee(profile) : undefined,
              onSharing: manages && profile.employee ? () => setSharingOf(profile) : undefined,
            }
          : undefined
      }
    />
  );
  const { group } = arrangement;
  const { choosing } = choice;
  const idsOf = (items: ProfileDataSummary[]) => items.map(({ id }) => id);
  const choiceBusy = choice.filling || sending || savedPdf.busy;

  return (
    <Stack gap="lg" maw={1100}>
      {nameDialog}
      {goingOn && choosing && (
        <ChoiceWindow
          {...goingOn}
          onClose={() => setGoingOn(undefined)}
          employeeOf={(id) => employeeOf.get(id)}
          onSend={() => {
            const goesOn = choice.watch();
            setSending(true);
            return (changed) => {
              setSending(false);
              if (!changed) return;
              if (goesOn()) choice.cancel();
              list.reload();
            };
          }}
        />
      )}
      {print.dialog}
      {pdf.dialog}
      {withoutEmployee && (
        <EmployeeFromProfile
          profileId={withoutEmployee.id}
          onClose={() => setWithoutEmployee(undefined)}
          onDone={(assigned) => onAssigned(withoutEmployee, assigned)}
          onTaken={list.reload}
        />
      )}
      {sharingOf?.employee && (
        <ShareWithEmployee
          title={tr("company.sharing.title", { name: sharingOf.employee.fullName })}
          sharing={sharingOf}
          note={
            employees?.items.find(({ id }) => id === sharingOf.employee?.id)?.hasAccount
              ? undefined
              : tr("company.sharing.noAccount")
          }
          onSave={(sharing) => void setSharing(sharingOf, sharing)}
          onClose={() => setSharingOf(undefined)}
        />
      )}
      <Group justify="space-between" align="flex-end" gap="md">
        <div>
          <Title order={1} size="h2">{tr("workplace.profiles.title")}</Title>
          {/* On phones it gives way to the profiles once there are some */}
          <Text c="dimmed" mt={4} className={onlyReads || profiles?.length === 0 ? undefined : "max-md:hidden"}>
            {tr(onlyReads ? "company.reader.description" : "workplace.profiles.description")}
          </Text>
          {choosing && actions.includes("tailor") && (
            <Anchor component={Link} to={TAILOR_MANY_ROUTE} size="sm" underline="always">
              {tr("company.tailoring.recent")}
            </Anchor>
          )}
        </div>
        {/* An empty list offers the same ways to start in its panel */}
        {(profiles?.length !== 0 || query) && (
          <Group gap="xs" className="max-md:w-full">
            {pdfAction?.pending && !choosing && (
              <Button
                variant={pdfAction.ready ? "light" : "default"}
                color={pdfAction.ready ? "green" : undefined}
                leftSection={pdfAction.icon}
                loading={pdfAction.loading}
                onClick={pdfAction.open}
                className="max-md:w-full"
              >
                {pdfAction.label}
              </Button>
            )}
            {mayEdit && !choosing && (
              <NewProfileMenu
                pdf={pdfAction?.pending ? undefined : pdfAction}
                onBlank={() => void onNew()}
                onJson={(file) => void onImport(file)}
                onMany={manages ? () => navigate(UPLOADS_ROUTE) : undefined}
              />
            )}
            {(choosing || (profiles && profiles.length > 0 && actions.length > 0)) && (
              <SelectButton size={36} selecting={choosing} onClick={() => !choiceBusy && toggleChoice()} />
            )}
            {/* Stays while the server arranges the list anew */}
            {(profiles ? profiles.length > 1 : rearranged || filter.employeeId || query) && (
              <ListMenu arrangement={arrangement} onArrange={arrange} />
            )}
          </Group>
        )}
      </Group>

      {(searchable || (employees && employees.items.length > 0)) && (
        <Group gap="xs">
          {searchable && (
            <TextInput
              type="search"
              leftSection={<Search size={16} />}
              placeholder={tr(manages ? "profiles.search.company" : "profiles.search.label")}
              aria-label={tr(manages ? "profiles.search.company" : "profiles.search.label")}
              maxLength={SEARCH_MAX_LENGTH}
              value={typed}
              onChange={(event) => setTyped(event.currentTarget.value)}
              className="w-full md:w-80"
            />
          )}
          {employees && employees.items.length > 0 && (
            <EmployeeSelect
              value={chosen}
              onChange={filter.choose}
              placeholder={tr("company.employees.all")}
              aria-label={tr("company.employees.filter")}
              className="w-full md:w-80"
            />
          )}
        </Group>
      )}

      {/* What waits for a decision comes first; what an employee offers, after what they have */}
      {!onlyReads && !choosing && !filter.employeeId && !query && <OfferedSection profiles={[]} />}

      {failed ? (
        <Alert color="red" title={tr("profiles.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={list.reload}>
            {tr("profiles.retry")}
          </Button>
        </Alert>
      ) : !profiles || (profiles.length === 0 && mayEdit && !pdf.settled) ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : profiles.length === 0 && query ? (
        <Text c="dimmed" role="status">
          {tr("profiles.search.nothing")}
        </Text>
      ) : profiles.length === 0 && !mayEdit ? (
        <Card withBorder radius="lg" padding="xl">
          <Text ta="center">{tr("company.reader.empty")}</Text>
        </Card>
      ) : profiles.length === 0 ? (
        <Card withBorder radius="lg" padding="xl">
          <Stack gap="lg">
            <Text ta="center" fw={500}>
              {filter.employee
                ? tr("company.employees.noProfiles", { name: filter.employee.fullName })
                : tr("workplace.profiles.empty")}
            </Text>
            <SimpleGrid cols={{ base: 1, md: 1 + (jsonTools ? 1 : 0) + (pdfAction ? 1 : 0) }} spacing="md">
              {pdfAction && (
                <StartOption
                  icon={pdfAction.icon}
                  // Also tells how a reading goes
                  title={pdfAction.label}
                  text={tr(`profiles.start.pdf.${pdfAction.ready ? "readyText" : "text"}`)}
                  loading={pdfAction.loading}
                  onClick={pdfAction.open}
                />
              )}
              <StartOption
                icon={<Plus size={18} />}
                title={tr("profiles.start.blank.title")}
                text={tr("profiles.start.blank.text")}
                loading={starting}
                onClick={() => void onNew()}
              />
              {jsonTools && jsonText && (
                <PickFile onPick={onImport} accept={jsonTools.JSON_FILES}>
                  {(props) => (
                    <StartOption
                      {...props}
                      icon={<jsonTools.JsonIcon size={18} />}
                      title={jsonText("menu.start")}
                      text={jsonText("menu.startText")}
                    />
                  )}
                </PickFile>
              )}
            </SimpleGrid>
          </Stack>
        </Card>
      ) : (
        <Stack gap="xl">
          {choosing && (
            <Checkbox
              label={list.hasMore ? tr("profiles.choice.all") : tr("lists.selectAll", { count: profiles.length })}
              {...boxOver(choice.chosen, idsOf(profiles), !list.hasMore)}
              disabled={choice.filling}
              onChange={({ currentTarget: { checked } }) =>
                checked
                  ? void choice.fill(() => true, () => false)
                  : choice.choose(idsOf(profiles), false)
              }
            />
          )}
          {groupsOf(profiles, group).map(({ key, title, items, last }) => {
            // The last group may go on with the next page
            const whole = !(last && list.hasMore);
            const none = manages && group === "project" ? "company.client.none" : `profiles.arrange.ungrouped.${group}`;
            const heading = group && (title || tr(key === MAIN_KEY ? "company.main.group" : none));
            return (
              <section key={key}>
                {group && heading && (
                  <Group gap="xs" mb="sm" wrap="nowrap" align="baseline">
                    {choosing ? (
                      <GroupBox
                        title={heading}
                        box={boxOver(choice.chosen, idsOf(items), whole)}
                        disabled={choice.filling}
                        onChange={(checked) =>
                          checked
                            ? void choice.fill(
                                (profile) => groupKeyOf(profile, group) === key,
                                (loaded) => whole || hasWholeGroup(loaded, group, key),
                              )
                            : choice.choose(idsOf(items), false)
                        }
                      />
                    ) : (
                      <Title order={2} size="h4" className="min-w-0 wrap-anywhere">
                        {heading}
                      </Title>
                    )}
                    {whole && <Text c="dimmed">{items.length}</Text>}
                  </Group>
                )}
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                  {items.map((profile) =>
                    choosing ? (
                      <ChoiceCard
                        key={profile.id}
                        profile={profile}
                        checked={choice.chosen.has(profile.id)}
                        onChange={(checked) => choice.choose([profile.id], checked)}
                      />
                    ) : (
                      card(profile)
                    ),
                  )}
                </SimpleGrid>
              </section>
            );
          })}
        </Stack>
      )}
      {profiles && profiles.length > 0 && (
        <LoadMore
          hasMore={list.hasMore}
          loading={list.loading}
          failed={list.failed}
          onLoadMore={list.loadMore}
        />
      )}
      {onlyReads && profiles && !query && <OfferedSection profiles={profiles} />}
      {choosing && (
        <SelectionBar
          count={choice.chosen.size}
          hidden={profiles ? hiddenOf(choice.chosen, idsOf(profiles)) : 0}
          actions={barActions}
          busy={choiceBusy}
          onClear={choice.clear}
          onCancel={choice.cancel}
        />
      )}
    </Stack>
  );
}
