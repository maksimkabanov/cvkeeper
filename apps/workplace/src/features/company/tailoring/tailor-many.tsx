import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Anchor, Button, Card, Center, Group, Input, Loader, Stack, Text, Title } from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { TailoringService } from "@repo/api-client";
import { usePageTitle } from "../../page-title/use-page-title";
import { useProfileT } from "../../profile-data/i18n";
import { requestSchema } from "../../profile-data/model/schema";
import { VacancyForm, type Asked } from "../../tailoring/components/vacancy-form";
import { limitProblemOf, tailoringProblemOf, type TailoringProblem } from "../../tailoring/model/tailoring-problem";
import { useProblemText } from "../../tailoring/use-problem-text";
import { useUnsavedChanges } from "../../unsaved/use-unsaved-changes";
import { isActive, useWaitNotice } from "../../waiting/use-wait-notice";
import { ProfileChooser } from "../profile-chooser";
import { TailoringRow, type Tailorings } from "./tailoring-row";

const POLL_MS = 2_000;
const PROFILES_MAX = requestSchema("CreateTailoringsDto").properties?.profileIds?.maxItems ?? 1;
const NOTHING_ASKED: Asked = { vacancy: "", wishes: "" };

/** One vacancy for many profiles of a company. The edits of each are decided on its own page. */
export function TailorMany() {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("company.tailoring.title"));
  const problemText = useProblemText();
  const [list, setList] = useState<Tailorings>();
  const [failed, setFailed] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [asked, setAsked] = useState(NOTHING_ASKED);
  /** The form is open over the edits that are there. */
  const [askingAgain, setAskingAgain] = useState(false);
  const [problem, setProblem] = useState<TailoringProblem>();
  const [sending, setSending] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    try {
      const loaded = await TailoringService.companyTailoringsControllerRecent();
      if (request !== latest.current) return;
      setList(loaded);
      setFailed(false);
    } catch {
      if (request === latest.current) setFailed(true);
    }
  }, []);
  useEffect(() => void load(), [load]);

  const items = list?.items ?? [];
  const waiting = items.some(isActive);
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [waiting, load]);
  // The newest is served last
  const notice = useWaitNotice(useMemo(() => list?.items.find(isActive), [list]));

  useUnsavedChanges(!sending && (asked.vacancy.trim() !== "" || asked.wishes.trim() !== ""));

  const send = async () => {
    setSending(true);
    setProblem(undefined);
    try {
      const sent = await TailoringService.companyTailoringsControllerAdd({
        profileIds: chosen,
        vacancy: asked.vacancy.trim(),
        wishes: asked.wishes.trim(),
        language: locale,
      });
      // An answer asked for before must not bring back the old list
      latest.current++;
      setList(sent);
      setAsked(NOTHING_ASKED);
      setChosen([]);
      setAskingAgain(false);
    } catch (error) {
      setProblem(tailoringProblemOf(error));
      await load();
    } finally {
      setSending(false);
    }
  };

  const replaced = items
    .filter(({ status, profile }) => status === "DONE" && chosen.includes(profile.id))
    .map(({ profile }) => profile.employee?.fullName ?? profile.title);

  if (list && !list.enabled && items.length === 0) return <Navigate to="/profiles" replace />;

  const content = () => {
    if (!list) {
      return failed ? (
        <Alert color="red" title={tr("profiles.errorGeneric")}>
          <Button size="xs" variant="light" color="red" onClick={() => void load()}>
            {tr("profiles.retry")}
          </Button>
        </Alert>
      ) : (
        <Center py="xl">
          <Loader />
        </Center>
      );
    }
    if (items.length === 0 || askingAgain) {
      return (
        <VacancyForm
          value={asked}
          onChange={setAsked}
          status={list}
          problem={problem && problemText(problem)}
          refusal={list.refusal && problemText(limitProblemOf(list.refusal))}
          sending={sending}
          onSend={() => void send()}
          onCancel={items.length > 0 ? () => setAskingAgain(false) : undefined}
          replaces={
            replaced.length > 0 ? tr("company.tailoring.replaces", { names: replaced.join(", ") }) : undefined
          }
          many={{
            count: chosen.length,
            field: (
              <div role="group" aria-labelledby="tailor-many-profiles">
                <Input.Label component="div" size="md" id="tailor-many-profiles">
                  {tr("company.tailoring.profiles")}
                </Input.Label>
                <Input.Description size="md" mb="xs">
                  {tr("company.tailoring.profilesHint", { max: PROFILES_MAX })}
                </Input.Description>
                <ProfileChooser chosen={chosen} onChange={setChosen} max={PROFILES_MAX} disabled={sending} />
              </div>
            ),
          }}
        />
      );
    }
    return (
      <Stack gap="sm">
        <Group justify="space-between" gap="sm">
          <div role="status">
            {waiting && (
              <>
                <Text size="sm">{tr(notice === undefined ? "tailor.reading" : "tailor.waiting")}</Text>
                {notice !== undefined && (
                  <Text size="sm">
                    {notice === 0
                      ? tr("resumeEditor.pdfUnderMinute")
                      : tr("resumeEditor.pdfMinutes", { minutes: notice })}
                  </Text>
                )}
                <Text size="sm" c="dimmed">
                  {tr("tailor.canLeave")}
                </Text>
              </>
            )}
          </div>
          <Button variant="default" disabled={waiting || !list.enabled} onClick={() => setAskingAgain(true)}>
            {tr("tailor.another")}
          </Button>
        </Group>
        <Card withBorder radius="lg" padding={0} component="ul" className="divide-y divide-border">
          {items.map((item) => (
            <TailoringRow key={item.id} item={item} />
          ))}
        </Card>
      </Stack>
    );
  };

  return (
    <Stack gap="lg" maw={800}>
      <div>
        <Anchor component={Link} to="/profiles" size="sm" c="dimmed">
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {tr("workplace.profiles.title")}
          </span>
        </Anchor>
        <Title order={1} size="h2" mt="xs">
          {tr("company.tailoring.title")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("company.tailoring.description")}
        </Text>
      </div>
      {content()}
    </Stack>
  );
}
