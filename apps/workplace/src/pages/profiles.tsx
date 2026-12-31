import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Anchor, Button, Card, Checkbox, Group, SimpleGrid, Stack, Text, TextInput, Title } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { ProfileDataService } from "@repo/api-client";
import { Search } from "lucide-react";
import { LoadFailed } from "../components/load-failed";
import { PageLoader } from "../components/page-loader";
import { EmployeeSelect } from "../features/company/employee-select";
import { EmployeeFromProfile } from "../features/company/from-profiles/employee-from-profile";
import { ShareWithEmployee } from "../features/company/share-with-employee";
import { TAILOR_MANY_ROUTE } from "../features/company/tailoring/route";
import { UPLOADS_ROUTE } from "../features/company/uploads/route";
import { useEmployee, useHasEmployees } from "../features/company/employee-queries";
import { useCompany } from "../features/company/use-company";
import { useEmployeeFilter } from "../features/company/use-employee-filter";
import { ProfileCard } from "../features/profile-list/profile-card";
import { useAddingProfiles } from "../features/profile-list/use-adding-profiles";
import { useProfileActions } from "../features/profile-list/use-profile-actions";
import { WaysToStart } from "../features/profile-list/ways-to-start";
import { SelectButton } from "../features/lists/select-button";
import { hiddenOf } from "../features/lists/selection";
import { SelectionBar } from "../features/lists/selection-bar";
import { usePageTitle } from "../features/page-title/use-page-title";
import { useNameDialog } from "../features/profile-data/components/name-dialog";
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
import { RevisedSection } from "../features/company/revised-section";
import { SkillLevelsButton } from "../features/company/skill-levels/skill-levels-button";
import { SkillProposalsSection } from "../features/company/skill-levels/skill-proposals-section";
import { groupsOf, MAIN_KEY } from "../features/profile-data/model/arrange";
import { choiceOf, fitting, type ChoiceAction, type Employees } from "../features/profile-data/model/choice";
import { useJsonTools } from "../features/profile-json/use-json-tools";
import type { ProfileDataSummary } from "../features/profile-data/model/types";
import { useResumeLinks } from "../features/resume-links/links-context";
import { useTailoringEnabled } from "../features/tailoring/use-tailoring-enabled";
import { useProfilePrint } from "../features/resumes/components/profile-print-dialog";
import { isInAppBrowser } from "../features/downloads/model/in-app-browser";
import { useSavedPdf } from "../features/resumes/components/use-saved-pdf";

/** So few profiles are seen at a glance, without a search. */
const SEARCH_FROM = 5;
/** As the api allows. */
const SEARCH_MAX_LENGTH = 200;

export function ProfilesPage() {
  const { tr } = useProfileT();
  usePageTitle(tr("workplace.profiles.title"));
  const navigate = useNavigate();
  const { ask: askNames, dialog: nameDialog } = useNameDialog();
  const jsonTools = useJsonTools();
  const { manages, mayEdit, onlyReads } = useCompany();
  const hasEmployees = useHasEmployees();
  const filter = useEmployeeFilter();
  const [typed, setTyped] = useState("");
  const [query] = useDebouncedValue(typed.trim(), 300);
  const { list, arrangement, arrange, rearranged } = useArrangedProfiles({ ...filter, search: query });
  const print = useProfilePrint();
  const savedPdf = useSavedPdf();
  const { share } = useResumeLinks();
  const profiles = list.items;
  const tailoring = useTailoringEnabled();
  /** The search field stays once it is there: what it finds may be few, and it must keep the focus. */
  const [searchable, setSearchable] = useState(false);
  if (!searchable && profiles && (list.hasMore || profiles.length > SEARCH_FROM)) setSearchable(true);
  // Only a failed first page replaces the list; a later one fails at its end.
  const failed = list.failed && profiles === undefined;

  const { group } = arrangement;

  const fail = () =>
    notifications.show({ color: "red", message: tr("profiles.errorGeneric") });

  const chosen = filter.employeeId ?? null;
  const { pdf, pdfAction, starting, onNew, onImport, failToAdd } = useAddingProfiles({ chosen, askNames, onFail: fail });

  const choice = useProfileChoice({
    allowed: (action) => {
      const { company, readers } = choiceOf(action);
      return company ? manages : mayEdit || readers === true;
    },
    scope: JSON.stringify([filter.employeeId, query]),
    onFail: fail,
  });
  /** The action that goes on in a window over the list, and the profiles it is done with. */
  const [goingOn, setGoingOn] = useState<{ action: ChoiceAction; profileIds: string[] }>();
  const [sending, setSending] = useState(false);
  /** Whose resumes those are that the list has shown or the api has found, also those that another filter hides now. */
  const [employeeOf, setEmployeeOf] = useState<Employees>(new Map());
  useEffect(() => {
    if (!profiles) return;
    setEmployeeOf((known) => new Map([...known, ...profiles.map(({ id, employee }) => [id, employee?.id] as const)]));
  }, [profiles]);
  /** All that the list has, or one group of it, also what is on pages that are not loaded. */
  const findAll = async (groupKey?: string) => {
    const found = await ProfileDataService.profileDataControllerFindIds(
      query || undefined,
      arrangement.sort,
      group,
      filter.employeeId,
      groupKey,
    );
    setEmployeeOf((known) => new Map([...known, ...found.items.map(({ id, employeeId }) => [id, employeeId ?? undefined] as const)]));
    return found;
  };
  const single = profiles?.length === 1 && !list.hasMore && !filter.employeeId && !query;
  /** The most used first: only some have a button of their own in the bar. */
  const actions: ChoiceAction[] = [
    // The browser of an app could not save the file
    ...(!single && !isInAppBrowser(navigator.userAgent) ? (["pdfs"] as const) : []),
    ...(!single ? (["sideBySide"] as const) : []),
    ...(manages && tailoring ? (["tailor"] as const) : []),
    // One profile gets its look in the editor
    ...(mayEdit && !single ? (["look"] as const) : []),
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

  const {
    onRename,
    onDuplicate,
    onMain,
    onDelete,
    onExport,
    sharingOf,
    setSharingOf,
    setSharing,
    withoutEmployee,
    setWithoutEmployee,
    onAssigned,
  } = useProfileActions({ list, group, employeeId: filter.employeeId, askNames, failToAdd, onFail: fail });
  const sharedWith = useEmployee(sharingOf?.employee?.id);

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
              onEmployee: manages && !profile.employee ? () => setWithoutEmployee(profile) : undefined,
              onSharing: manages && profile.employee ? () => setSharingOf(profile) : undefined,
            }
          : undefined
      }
    />
  );
  const { choosing } = choice;
  const idsOf = (items: ProfileDataSummary[]) => items.map(({ id }) => id);
  const everything = { shown: idsOf(profiles ?? []), whole: !list.hasMore };
  const all = choice.known(everything);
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
            sharedWith?.hasAccount === false ? tr("company.sharing.noAccount") : undefined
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
            {onlyReads && <SkillLevelsButton size="sm" />}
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

      {(searchable || hasEmployees) && (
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
          {hasEmployees && (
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
      {!onlyReads && !choosing && !filter.employeeId && !query && (
        <>
          {manages && <RevisedSection />}
          {manages && <SkillProposalsSection />}
          <OfferedSection />
        </>
      )}

      {failed ? (
        <LoadFailed title={tr("profiles.loadFailed")} onRetry={list.reload} />
      ) : !profiles || (profiles.length === 0 && mayEdit && !pdf.settled) ? (
        <PageLoader />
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
            <WaysToStart pdf={pdfAction} starting={starting} onBlank={() => void onNew()} onJson={onImport} />
          </Stack>
        </Card>
      ) : (
        <Stack gap="xl">
          {choosing && (
            <Checkbox
              label={all.complete ? tr("lists.selectAll", { count: all.ids.length }) : tr("profiles.choice.all")}
              {...choice.boxOver(everything)}
              disabled={choice.filling}
              onChange={({ currentTarget: { checked } }) =>
                checked && !all.complete ? void choice.fill(() => findAll()) : choice.choose(all.ids, checked)
              }
            />
          )}
          {groupsOf(profiles, group).map(({ key, title, items, last }) => {
            // The last group may go on with the next page
            const whole = !(last && list.hasMore);
            const over = { key: `${group}:${key}`, shown: idsOf(items), whole };
            const members = choice.known(over);
            const none = manages && group === "project" ? "company.client.none" : `profiles.arrange.ungrouped.${group}`;
            const heading = group && (title || tr(key === MAIN_KEY ? "company.main.group" : none));
            return (
              <section key={key}>
                {group && heading && (
                  <Group gap="xs" mb="sm" wrap="nowrap" align="baseline">
                    {choosing ? (
                      <GroupBox
                        title={heading}
                        box={choice.boxOver(over)}
                        disabled={choice.filling}
                        onChange={(checked) =>
                          checked && !members.complete
                            ? void choice.fill(() => findAll(key), over.key)
                            : choice.choose(members.ids, checked)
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
      {onlyReads && profiles && !query && <OfferedSection first={profiles[0]} />}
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
