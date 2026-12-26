import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Anchor, Button, Card, Center, Group, Input, Loader, Stack, Text, Title } from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { TailoringService } from "@repo/api-client";
import { usePageTitle } from "../../page-title/use-page-title";
import { useProfileT } from "../../profile-data/i18n";
import { statusOf } from "../../profile-data/api";
import { choiceOf, choicePath, chosenOf } from "../../profile-data/model/choice";
import { VacancyForm, type Asked } from "../../tailoring/components/vacancy-form";
import { limitProblemOf, tailoringProblemOf } from "../../tailoring/model/tailoring-problem";
import { useProblemText } from "../../tailoring/use-problem-text";
import { useUnsavedChanges } from "../../unsaved/use-unsaved-changes";
import { useAsking } from "../../waiting/use-asking";
import { isActive, useWaitNotice } from "../../waiting/use-wait-notice";
import { useSeen } from "../../waiting-results/waiting-results-context";
import { ProfileChooser } from "../profile-chooser";
import { TAILOR_MANY_ROUTE } from "./route";
import { nameOf, TailoringRow, type Tailorings } from "./tailoring-row";

const POLL_MS = 2_000;
const PROFILES_MAX = choiceOf("tailor").max ?? 1;
const NOTHING_ASKED: Asked = { vacancy: "", wishes: "" };

/** One vacancy for many profiles of a company, which are chosen in the list first. The edits of each are decided on its own page. */
export function TailorMany() {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("company.tailoring.title"));
  const problemText = useProblemText();
  const [list, setList] = useState<Tailorings>();
  const [failed, setFailed] = useState(false);
  const navigate = useNavigate();
  const { state } = useLocation();
  const [chosen, setChosen] = useState(() => chosenOf(state).slice(0, PROFILES_MAX));
  /** The choice is changed here, so that the text of the vacancy stays. */
  const [choosing, setChoosing] = useState(false);
  const [asked, setAsked] = useState(NOTHING_ASKED);
  const [formOpen, setFormOpen] = useState(chosen.length > 0);
  const [problem, setProblem] = useState<string>();
  const [sending, setSending] = useState(false);
  /** The texts and the choice stay until the edits are there, for another try with what failed. */
  const [sent, setSent] = useState(false);
  /** Grows when the chosen may be gone, so that they are loaded again. */
  const [chooser, setChooser] = useState(0);
  const latest = useRef(0);
  /** The newest request whose answer is shown: a slow one still counts, an older one after it does not. */
  const shown = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    try {
      const loaded = await TailoringService.companyTailoringsControllerRecent();
      if (request < shown.current) return;
      shown.current = request;
      setList(loaded);
      setFailed(false);
    } catch {
      if (request > shown.current) setFailed(true);
    }
  }, []);
  useEffect(() => void load(), [load]);

  const items = list?.items ?? [];
  const waiting = items.some(isActive);
  useAsking(waiting, load, POLL_MS);
  // The newest is served last
  const notice = useWaitNotice(useMemo(() => list?.items.find(isActive), [list]));

  useEffect(() => {
    if (!sent || waiting || !list) return;
    const done = new Set(list.items.flatMap(({ status, profile }) => (status === "DONE" ? [profile.id] : [])));
    const left = chosen.filter((id) => !done.has(id));
    setSent(false);
    setChosen(left);
    if (left.length === 0) setAsked(NOTHING_ASKED);
  }, [sent, waiting, list, chosen]);

  const asking = formOpen && !waiting;
  // The form stands in place of the list
  useSeen(asking ? [] : items.flatMap((item) => (isActive(item) ? [] : [item.id])));
  useUnsavedChanges(asking && !sending && (asked.vacancy.trim() !== "" || asked.wishes.trim() !== ""));

  const send = async () => {
    setSending(true);
    setProblem(undefined);
    try {
      const answer = await TailoringService.companyTailoringsControllerAdd({
        profileIds: chosen,
        vacancy: asked.vacancy.trim(),
        wishes: asked.wishes.trim(),
        language: locale,
      });
      // An answer asked for before must not bring back the old list
      shown.current = ++latest.current;
      setList(answer);
      setSent(true);
      setFormOpen(false);
      setChoosing(false);
      // A reload must not open the form for them again
      navigate(TAILOR_MANY_ROUTE, { replace: true, state: null });
    } catch (error) {
      if (statusOf(error) === 404) {
        setChosen([]);
        setChooser((count) => count + 1);
        setChoosing(true);
        setProblem(tr("company.tailoring.gone"));
      } else {
        setProblem(problemText(tailoringProblemOf(error)));
      }
      await load();
    } finally {
      setSending(false);
    }
  };

  const replaced = items
    .filter(({ status, profile }) => status === "DONE" && chosen.includes(profile.id))
    .map(({ profile }) => nameOf(profile));

  if (list && items.length === 0) {
    if (!list.enabled) return <Navigate to="/profiles" replace />;
    if (!formOpen) return <Navigate to={choicePath("tailor")} replace />;
  }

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
    if (asking) {
      return (
        <VacancyForm
          value={asked}
          onChange={setAsked}
          status={list}
          problem={problem}
          refusal={list.refusal && problemText(limitProblemOf(list.refusal))}
          sending={sending}
          onSend={() => void send()}
          onCancel={items.length > 0 ? () => setFormOpen(false) : undefined}
          replaces={
            replaced.length > 0 ? tr("company.tailoring.replaces", { names: replaced.join(", ") }) : undefined
          }
          many={{
            count: chosen.length,
            attempts: list.attempts,
            field: (
              <div role="group" aria-labelledby="tailor-many-profiles">
                <Input.Label component="div" size="md" id="tailor-many-profiles">
                  {tr("company.tailoring.profiles")}
                </Input.Label>
                <Input.Description size="md" mb="xs">
                  {tr("company.tailoring.profilesHint", { max: PROFILES_MAX })}
                </Input.Description>
                {choosing ? (
                  <ProfileChooser key={chooser} chosen={chosen} onChange={setChosen} max={PROFILES_MAX} disabled={sending} />
                ) : (
                  <Group gap="sm">
                    <Text>{tr("profiles.choice.chosen", { count: chosen.length })}</Text>
                    <Button variant="default" size="xs" onClick={() => setChoosing(true)} disabled={sending}>
                      {tr("profiles.choice.change")}
                    </Button>
                  </Group>
                )}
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
                  {tr("company.tailoring.canLeave")}
                </Text>
              </>
            )}
          </div>
          <Button variant="default" disabled={waiting || !list.enabled} onClick={() => {
              // Those that failed are still chosen, with the text of the vacancy
              if (chosen.length > 0) setFormOpen(true);
              else navigate(choicePath("tailor"));
            }}>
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
