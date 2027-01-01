import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { ActionIcon, Alert, Anchor, Button, Card, Group, Loader, Progress, Stack, Text, Title } from "@mantine/core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { ArrowLeft, Check, Upload as UploadIcon, X } from "lucide-react";
import { Link } from "react-router";
import { ApiError, ResumeUploadsService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { PageLoader } from "../../../components/page-loader";
import { PickFiles } from "../../../components/pick-file";
import { usePageTitle } from "../../page-title/use-page-title";
import { usePlanOffer } from "../../plans/offer-context";
import { preferenceOf } from "../../preferences/preferences";
import { limitReachedOf, profileLimitOf, statusOf } from "../../profile-data/api";
import { useImportReport } from "../../profile-data/components/resume-import";
import { useJsonTools } from "../../profile-json/use-json-tools";
import { useProfileT } from "../../profile-data/i18n";
import { jobProblemOf, limitProblemOf } from "../../profile-data/model/pdf-problem";
import { RESUME_FILES } from "../../profile-data/model/resume-files";
import { importDocument, titleForImport, type ImportedDocument } from "../../profile-data/model/transfer";
import { sharedProfiles } from "../../resume-links/shared-profiles";
import { useUnsavedChanges } from "../../unsaved/use-unsaved-changes";
import { fetchAnew } from "../../queries/query-changes";
import { isActive } from "../../waiting/use-wait-notice";
import { employeeQuery, useEmployeesChanged, useHasEmployees } from "../employee-queries";
import { useAlike } from "../use-alike";
import { decide, isReady, isReadyWithOthers, withAdded, type Choice, type Confirmed, type Decision, type Upload } from "./decisions";
import { canRetry, fileKind, isOnItsWay, type SendProblem } from "./sender";
import { UploadRow } from "./upload-row";
import { useUploads } from "./use-uploads";

/** What became of a file on this page. */
type Made = Confirmed & { profileId: string; employee: string; document: ImportedDocument };

const changedByImport = ({ repairs, removed, linked }: ImportedDocument) => repairs.length + removed.length + linked > 0;

/** Many resume files of a company at once: they are read by themselves, then a manager decides on each. */
export function Uploads() {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("company.uploads.title"));
  const client = useQueryClient();
  const hasEmployees = useHasEmployees() !== false;
  const employeesChanged = useEmployeesChanged();
  const jsonTools = useJsonTools();
  const { offerPlans } = usePlanOffer();
  const showReport = useImportReport();
  const { list, failed, reload, forget, outgoing, sent, sender, notice } = useUploads();
  const [choices, setChoices] = useState<Record<string, Choice | undefined>>({});
  const [problems, setProblems] = useState<Record<string, string | undefined>>({});
  const [made, setMade] = useState<Made[]>([]);
  const [dragged, setDragged] = useState(false);

  const sending = outgoing.filter(isOnItsWay).length;
  useUnsavedChanges(sending > 0);

  const items = list?.items;
  const read = useMemo(() => items?.filter(({ status }) => status === "DONE") ?? [], [items]);
  const reading = items?.filter(isActive) ?? [];
  const unread = items?.filter(({ status }) => status === "FAILED") ?? [];
  const chosen = useMemo(
    () => [
      ...made.map(({ employeeId }) => employeeId),
      ...Object.values(choices).flatMap((choice) =>
        choice?.person && "employeeId" in choice.person ? (choice.person.employeeId ?? []) : [],
      ),
    ],
    [made, choices],
  );
  const { employees: people, failed: notCompared, retry, isCompared } = useAlike(items && read, chosen);
  const decisions = useMemo(() => decide(read, choices, people ?? [], made), [read, choices, people, made]);
  const isShown = (fits: (decision: Decision) => boolean) => (upload: Upload) =>
    fits(decisions.get(upload.id) as Decision) && isCompared({ name: upload.name, email: upload.email });
  const ready = read.filter(isShown(isReadyWithOthers));
  const toCheck = read.filter(isShown((decision) => isReady(decision) && decision.needsCheck));

  const dateText = (date: Date) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(date);

  const problemText = (problem: SendProblem, file?: File) => {
    if (problem.key === "type") return tr("company.uploads.wrongType");
    if (problem.key === "full") return tr("company.uploads.full");
    const max = (file && fileKind(file) === "json" ? list?.maxJsonBytes : list?.maxPdfBytes) ?? 0;
    return tr(`profiles.pdf.problems.${problem.key}`, {
      date: problem.availableAt ? dateText(problem.availableAt) : "",
      size: new Intl.NumberFormat(locale).format(Math.floor((max / 1024 / 1024) * 10) / 10),
    });
  };

  // The plans open once for all files that a limit has stopped, not for each of them
  const stopped = outgoing.find(({ problem }) => problem?.key === "limit");
  const stoppedText = stopped?.problem && problemText(stopped.problem);
  const offer = useRef(() => {});
  useEffect(() => {
    offer.current = () => stoppedText && offerPlans("PARSES", stoppedText);
  });
  useEffect(() => {
    if (stopped !== undefined) offer.current();
  }, [stopped !== undefined]); // eslint-disable-line react-hooks/exhaustive-deps

  const takesFiles = list !== undefined && (list.readsPdf || jsonTools !== undefined);
  const add = (files: File[]) =>
    takesFiles && sender.add(files, { resume: list.maxPdfBytes, json: jsonTools ? list.maxJsonBytes : undefined });

  const onChange = useCallback((id: string, change: Choice) => {
    setChoices((all) => ({ ...all, [id]: { ...all[id], ...change } }));
    setProblems((all) => ({ ...all, [id]: undefined }));
  }, []);

  /** Whether the employee was deleted since; the rows show it then. */
  const isGone = async (employeeId: string | null) => {
    if (employeeId === null) return false;
    const now = await fetchAnew(client, employeeQuery(employeeId)).catch(() => undefined);
    if (now === null) await employeesChanged();
    return now === null;
  };

  /** Makes the profile. "stop" when a limit would refuse the next ones too. */
  const confirm = async (upload: Upload, decision: Decision, before: Made[]): Promise<Made | "failed" | "stop"> => {
    const { person, replaces, shared } = decision;
    const tell = (problem: string) => setProblems((all) => ({ ...all, [upload.id]: problem }));
    try {
      const { content } = await ResumeUploadsService.uploadsControllerDraft(upload.id);
      const document = importDocument(content);
      const { profileId, employeeId } = await ResumeUploadsService.uploadsControllerConfirm(upload.id, {
        title: titleForImport(upload.fileName, tr("company.profileTitle")),
        content: document.content,
        ...("newName" in person ? { newEmployee: { fullName: person.newName.trim() } } : { employeeId: person.employeeId ?? "" }),
        ...(replaces
          ? { replaces: { id: replaces.id, updatedAt: replaces.updatedAt } }
          : { visibility: shared ? ("SHARED_WITH_EMPLOYEE" as const) : ("INTERNAL" as const) }),
      });
      const employee =
        "newName" in person
          ? person.newName.trim()
          : (people?.find(({ id }) => id === employeeId)?.fullName ??
            // Added for a file just before, so not among the people yet
            before.find((one) => one.employeeId === employeeId)?.employee ??
            "");
      // Known at once, so that a later file of the same person does not ask for a new employee again
      if (!people?.some(({ id }) => id === employeeId)) {
        client.setQueryData(employeeQuery(employeeId).queryKey, {
          id: employeeId,
          fullName: employee,
          email: null,
          createdAt: new Date().toISOString(),
          profiles: 1,
          tailored: 0,
          hasAccount: false,
          manages: false,
          status: "none",
          accountEmail: null,
          fixedEmail: null,
          invitedUntil: null,
        });
      }
      forget(upload.id);
      if (replaces) {
        // Another file for the same profile was chosen over what is no longer there
        setChoices((all) =>
          Object.fromEntries(
            Object.entries(all).map(([id, choice]) => [
              id,
              choice?.replaces?.id === replaces.id ? { ...choice, replaces: undefined } : choice,
            ]),
          ),
        );
      }
      const { id: uploadId, fileName, name, email } = upload;
      const result = { uploadId, fileName, name, email, profileId, employeeId, employee, document };
      setMade((all) => [result, ...all]);
      return result;
    } catch (error) {
      const profiles = profileLimitOf(error);
      const added = limitReachedOf(error, "employees");
      if (profiles !== undefined || added !== undefined) {
        const reason =
          profiles !== undefined
            ? tr("company.uploads.profilesLimit", { limit: profiles })
            : tr("company.employees.limitReached", { limit: added ?? "" });
        tell(reason);
        offerPlans(profiles !== undefined ? "PROFILES" : "EMPLOYEES", reason);
        return "stop";
      }
      if (statusOf(error) === 409) {
        setChoices((all) => ({ ...all, [upload.id]: { ...all[upload.id], replaces: undefined } }));
        tell(tr("company.uploads.changed"));
      } else if (statusOf(error) === 404) {
        // Another manager has decided on the file, or the employee or the profile is gone: the lists show which
        const [now] = await Promise.all([reload(), employeesChanged()]);
        if (now?.items.some(({ id }) => id === upload.id)) {
          setChoices((all) => ({ ...all, [upload.id]: { ...all[upload.id], replaces: undefined } }));
          tell(tr("company.uploads.gone"));
        } else {
          notifications.show({ color: "yellow", message: tr("company.uploads.decided", { file: upload.fileName }) });
        }
      } else if (statusOf(error) === 400 && "employeeId" in person && (await isGone(person.employeeId))) {
        tell(tr("company.uploads.gone"));
      } else {
        tell(tr("profiles.errorGeneric"));
        // Without an answer it may have been done all the same
        if (!(error instanceof ApiError)) void reload();
      }
      return "failed";
    }
  };

  /** One after another: an employee added for one file gets the later files of the same person. */
  const { mutate: confirmAll, isPending: confirming } = useMutation({
    mutationFn: async (uploads: Upload[]) => {
      const done = [...made];
      const added = new Map<string, string>();
      const replaced = new Set<string>();
      let count = 0;
      for (const upload of uploads) {
        const shown = decisions.get(upload.id) as Decision;
        const decision = withAdded(shown, added);
        if (decision.replaces && replaced.has(decision.replaces.id)) {
          setProblems((all) => ({ ...all, [upload.id]: tr("company.uploads.changed") }));
          continue;
        }
        const result = await confirm(upload, decision, done);
        if (result === "stop") break;
        if (result === "failed") continue;
        if (decision.replaces) replaced.add(decision.replaces.id);
        done.unshift(result);
        if ("newName" in shown.person) added.set(shown.firstFile, result.employeeId);
        count += 1;
      }
      return count;
    },
    onSuccess: (count) => {
      if (count === 0) return;
      notifications.show({ color: "green", message: tr("company.uploads.done", { count }) });
      void employeesChanged();
    },
  });
  const checking = useMutation({ mutationFn: sharedProfiles });
  const busy = confirming || checking.isPending;

  /** Asks first when readers of the replaced profiles would see the change at once. */
  const onConfirm = async (uploads: Upload[]) => {
    if (busy) return;
    const targets = uploads.flatMap(({ id }) => decisions.get(id)?.replaces ?? []);
    if (targets.length === 0 || !preferenceOf("warnAboutReaders")) return confirmAll(uploads);
    const links = await checking.mutateAsync([...new Set(targets.map(({ id }) => id))]);
    if (links === "signedOut") return;
    const read = new Set(links?.filter(({ opens }) => opens).map(({ profileDataId }) => profileDataId));
    if (links && read.size === 0) return confirmAll(uploads);
    const titles = new Set(targets.filter(({ id }) => read.has(id)).map(({ title }) => title));
    modals.openConfirmModal({
      title: tr(links ? "share.replace.title" : "share.unknown.title"),
      children: (
        <Text size="sm" className="wrap-anywhere">
          {links ? tr("share.replace.text", { titles: [...titles].join(", ") }) : tr("share.unknown.text")}
        </Text>
      ),
      labels: { confirm: tr("profileReplace.replace"), cancel: tr("company.cancel") },
      onConfirm: () => confirmAll(uploads),
    });
  };

  const remove = async ({ id }: Upload) => {
    try {
      await ResumeUploadsService.uploadsControllerRemove(id);
      forget(id);
    } catch (error) {
      // Decided on by somebody else, or being read since
      if (![404, 409].includes(statusOf(error) ?? 0)) {
        notifications.show({ color: "red", message: tr("profiles.errorGeneric") });
      }
    }
    void reload();
  };

  const onLeaveOut = (upload: Upload) =>
    modals.openConfirmModal({
      title: tr("company.uploads.leaveOutTitle"),
      children: (
        <Text size="sm" className="wrap-anywhere">
          {tr("company.uploads.leaveOutText", { file: upload.fileName })}
        </Text>
      ),
      labels: { confirm: tr("company.uploads.leaveOut"), cancel: tr("company.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => void remove(upload),
    });

  // The rows are drawn again only when their own data changes
  const actions = useRef({ onConfirm, onLeaveOut });
  useEffect(() => {
    actions.current = { onConfirm, onLeaveOut };
  });
  const rowsRead = useRef(read);
  useEffect(() => {
    rowsRead.current = read;
  });
  const confirmRow = useCallback(
    (id: string) => void actions.current.onConfirm(rowsRead.current.filter((upload) => upload.id === id)),
    [],
  );
  const leaveRow = useCallback((upload: Upload) => actions.current.onLeaveOut(upload), []);

  const dismissButton = (label: string, onClick: () => void) => (
    <ActionIcon variant="subtle" color="gray" className="shrink-0 pointer-coarse:size-10" aria-label={label} onClick={onClick}>
      <X size={16} />
    </ActionIcon>
  );

  const drop = {
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      setDragged(true);
    },
    onDragLeave: () => setDragged(false),
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      setDragged(false);
      add([...event.dataTransfer.files]);
    },
  };

  const refusal = list?.refusal && limitProblemOf(list.refusal);
  const refused = outgoing.filter(({ state }) => state === "refused");
  const waits = sending === 0 && reading.length > 0;

  return (
    <Stack gap="lg" maw={800}>
      <div>
        <Anchor component={Link} to="/employees" size="sm" c="dimmed">
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {tr("company.employees.title")}
          </span>
        </Anchor>
        <Title order={1} size="h2" mt="xs">
          {tr("company.uploads.title")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("company.uploads.description")}
        </Text>
      </div>

      {!list || !people ? (
        (failed && !list) || (notCompared && !people) ? (
          <LoadFailed title={tr("profiles.errorGeneric")} onRetry={() => (notCompared ? retry() : void reload())} />
        ) : (
          <PageLoader />
        )
      ) : (
        <>
          <Card withBorder radius="lg" padding="lg" className={dragged ? "border-dashed bg-muted" : "border-dashed"} {...drop}>
            <Stack gap="sm" align="flex-start">
              <PickFiles accept={`${RESUME_FILES}${jsonTools ? `,${jsonTools.JSON_FILES}` : ""}`} onPick={add}>
                {(props) => (
                  <Button {...props} disabled={!takesFiles} leftSection={<UploadIcon size={16} />} className="max-md:w-full">
                    {tr("company.uploads.choose")}
                  </Button>
                )}
              </PickFiles>
              <Text size="sm">
                {!list.readsPdf && jsonTools
                  ? jsonTools.jsonTexts(locale)("uploads.onlyJson")
                  : tr(list.readsPdf ? "company.uploads.dropHint" : "company.uploads.off")}{" "}
                {list.readsPdf && tr("profiles.pdf.remaining", { remaining: list.remaining, limit: list.limit })}
              </Text>
              {refusal && !stopped && <Alert color="yellow">{problemText(refusal)}</Alert>}
              {list.readsPdf && (
                <Text size="sm" c="dimmed">
                  {tr("company.uploads.privacy")}{" "}
                  <Anchor href={`/${locale}/privacy`} target="_blank" size="sm" underline="always">
                    {tr("profiles.pdf.privacyLink")}
                  </Anchor>
                </Text>
              )}
            </Stack>
          </Card>

          {sending > 0 && (
            <Card withBorder radius="lg" padding="md">
              <Text fw={600}>{tr("company.uploads.sending", { sent, total: sent + sending })}</Text>
              <Progress
                value={(sent / (sent + sending)) * 100}
                my="xs"
                aria-label={tr("company.uploads.progress")}
              />
              <Text size="sm">{tr("company.uploads.stay")}</Text>
            </Card>
          )}

          {/* Always there, or a screen reader would not tell what comes into it */}
          <div role="status" className={waits ? undefined : "sr-only"}>
            {waits && (
              <Alert
                color="green"
                icon={sent > 0 ? <Check size={16} /> : <Loader size={16} color="green" />}
                title={sent > 0 ? tr("company.uploads.sent", { count: sent }) : undefined}
              >
                <Text size="sm">{tr("company.uploads.canLeave")}</Text>
                <Text size="sm" mt={4}>
                  {tr(notice === undefined ? "company.uploads.reading" : "company.uploads.busy")}{" "}
                  {notice !== undefined &&
                    (notice === 0
                      ? tr("resumeEditor.pdfUnderMinute")
                      : tr("resumeEditor.pdfMinutes", { minutes: notice }))}
                </Text>
              </Alert>
            )}
          </div>

          {refused.length + unread.length > 0 && (
            <Stack gap="xs" component="section">
              <Group justify="space-between">
                <Title order={2} size="h4">
                  {tr("company.uploads.failedTitle")}
                </Title>
                {refused.some(canRetry) && (
                  <Button variant="default" onClick={() => sender.retry()}>
                    {tr("profiles.retry")}
                  </Button>
                )}
              </Group>
              <Card withBorder radius="lg" padding={0} component="ul" className="divide-y divide-border">
                {refused.map(({ key, file, problem }) => (
                  <FileLine
                    key={key}
                    name={file.name}
                    text={problem && problemText(problem, file)}
                    action={dismissButton(tr("company.uploads.dismiss", { file: file.name }), () => sender.dismiss(key))}
                  />
                ))}
                {unread.map((upload) => (
                  <FileLine
                    key={upload.id}
                    name={upload.fileName}
                    text={problemText(jobProblemOf(upload))}
                    action={dismissButton(tr("company.uploads.dismiss", { file: upload.fileName }), () => void remove(upload))}
                  />
                ))}
              </Card>
            </Stack>
          )}

          {read.length > 0 && (
            <Stack gap="sm" component="section">
              {notCompared && <LoadFailed title={tr("company.employees.loadFailed")} onRetry={retry} />}
              <Group justify="space-between" align="flex-end">
                <div className="flex-1 basis-80">
                  <Title order={2} size="h4">
                    {tr("company.uploads.readTitle", { count: read.length })}
                  </Title>
                  <Text size="sm" c="dimmed">
                    {tr("company.uploads.readHint")}
                  </Text>
                  {read.length > 1 && toCheck.length > 0 && (
                    <Text size="sm">{tr("company.uploads.toCheck", { count: toCheck.length })}</Text>
                  )}
                </div>
                {read.length > 1 && (
                  <Button
                    className="max-md:w-full"
                    loading={busy}
                    disabled={ready.length === 0}
                    onClick={() => void onConfirm(ready)}
                  >
                    {tr("company.uploads.confirmAll", { count: ready.length })}
                  </Button>
                )}
              </Group>
              <Stack gap="sm" component="ul">
                {read.map((upload) => {
                  const decision = decisions.get(upload.id) as Decision;
                  const { person } = decision;
                  return (
                    <UploadRow
                      key={upload.id}
                      upload={upload}
                      decision={decision}
                      employee={"employeeId" in person ? people.find(({ id }) => id === person.employeeId) : undefined}
                      hasEmployees={hasEmployees}
                      busy={busy || !isCompared(upload)}
                      problem={problems[upload.id]}
                      onChange={onChange}
                      onConfirm={confirmRow}
                      onLeaveOut={leaveRow}
                    />
                  );
                })}
              </Stack>
            </Stack>
          )}

          {reading.length > 0 && (
            <Stack gap="xs" component="section">
              <Title order={2} size="h4">
                {tr("company.uploads.readingTitle")}
              </Title>
              <Card withBorder radius="lg" padding={0} component="ul" className="divide-y divide-border">
                {reading.map((upload) => (
                  <FileLine
                    key={upload.id}
                    name={upload.fileName}
                    action={
                      upload.status === "QUEUED" &&
                      dismissButton(tr("company.uploads.dismiss", { file: upload.fileName }), () => void remove(upload))
                    }
                  />
                ))}
              </Card>
            </Stack>
          )}

          {made.length > 0 && (
            <Stack gap="xs" component="section">
              <Title order={2} size="h4">
                {tr("company.uploads.madeTitle")}
              </Title>
              <Card withBorder radius="lg" padding={0} component="ul" className="divide-y divide-border">
                {made.map(({ uploadId, profileId, employee, fileName, document }) => (
                  <li key={uploadId} className="px-4 py-3 wrap-anywhere">
                    <Anchor component={Link} to={`/profiles/${profileId}`} fw={600}>
                      {employee}
                    </Anchor>
                    <Text size="sm" c="dimmed">
                      {fileName}
                    </Text>
                    {changedByImport(document) && (
                      <Button
                        variant="subtle"
                        size="compact-sm"
                        className="-ml-2 pointer-coarse:min-h-10"
                        onClick={() => showReport(document)}
                      >
                        {tr("company.uploads.report")}
                      </Button>
                    )}
                  </li>
                ))}
              </Card>
            </Stack>
          )}
        </>
      )}
    </Stack>
  );
}

function FileLine({ name, text, action }: { name: string; text?: string; action?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-4 py-2">
      <div className="min-w-0 flex-1 wrap-anywhere">
        <Text size="sm" fw={500}>
          {name}
        </Text>
        {text && <Text size="sm">{text}</Text>}
      </div>
      {action}
    </li>
  );
}
