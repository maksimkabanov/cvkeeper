import { useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { Alert, Button, Group, Loader, Paper, Stack, Text, Title, UnstyledButton } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { ArrowLeft, ArrowRight, Check, Eye, FileDown, Pencil, Plus, Share2 } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";
import { SectionErrorBoundary } from "../../error-reports/section-error-boundary";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { SectionForm, type ListSectionId } from "../../profile-data/components/sections";
import { useProfileT } from "../../profile-data/i18n";
import { cleanResume } from "../../profile-data/model/document";
import { hasSection, withoutBlankEntries } from "../../profile-data/model/entries";
import { ResumePreview } from "../../resumes/components/resume-preview";
import { CompareTemplates } from "../../resumes/components/compare-templates";
import { FoldedTemplatePicker } from "../../resumes/components/template-picker";
import type { useLook } from "../../resumes/components/use-template-choice";
import { Drawer } from "../../windows/windows";
import { adviceFor, GUIDE_STEPS, isStepDone, stepOfAdvice, type GuideStep } from "../model/steps";

/** Leaving a field may show its error and push a button away from under the mouse before the click. */
const keepInField = (event: MouseEvent) => event.preventDefault();

/** Often in a resume, but not in every one. */
const MORE_SECTIONS = ["languages", "projects", "certificates"] as const satisfies readonly ListSectionId[];

type Look = ReturnType<typeof useLook>;

/** The resume as it is now, beside the form or in a panel: blank entries, which a step opens with, are left out. */
function LivePage({ look }: { look: Look }) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const data = useMemo(() => withoutBlankEntries(cleanResume(content)), [content]);
  if (look.failed) {
    return (
      <Alert color="red" title={tr("templates.loadFailed")}>
        <Button size="xs" variant="light" color="red" onClick={look.retry}>
          {tr("templates.retry")}
        </Button>
      </Alert>
    );
  }
  if (!look.chosen) return <Loader />;
  return (
    <SectionErrorBoundary>
      <ResumePreview
        templateId={look.chosen.request.templateId}
        settings={look.chosen.request.settings}
        data={data}
        title={tr("resumeEditor.previewTitle")}
        failedText={tr("resumeEditor.previewFailed")}
      />
    </SectionErrorBoundary>
  );
}

function Steps({ step, onGo }: { step: GuideStep; onGo: (step: GuideStep) => void }) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  return (
    <ol className="flex gap-1 sm:gap-2" aria-label={tr("guide.steps.label")}>
      {GUIDE_STEPS.map((id, index) => {
        const current = id === step;
        const done = id !== "ready" && isStepDone(content, id);
        return (
          <li key={id} className={current ? "min-w-0 flex-[2] sm:flex-1" : "min-w-0 flex-1"}>
            <UnstyledButton
              onClick={() => onGo(id)}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex h-11 w-full items-center justify-center gap-2 rounded-lg border px-2 text-sm transition-colors",
                current ? "border-primary bg-primary/5 font-semibold" : "border-border hover:bg-muted",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full text-xs",
                  done ? "bg-primary text-primary-foreground" : "border border-border",
                )}
              >
                {done ? <Check size={12} /> : index + 1}
              </span>
              {/* On phones only the open step has room for its name */}
              <span className={cn("truncate", !current && "max-sm:sr-only")}>{tr(`guide.steps.${id}`)}</span>
              {done && <span className="sr-only">{tr("guide.steps.done")}</span>}
            </UnstyledButton>
          </li>
        );
      })}
    </ol>
  );
}

/** Leads through a first profile, one section at a time, to the resume it makes. */
export function ProfileGuide({
  step,
  look,
  onGo,
  onAddMore,
  onEditPage,
  onClose,
  onDownload,
  downloading,
  onShare,
}: {
  step: GuideStep;
  look: Look;
  /** Opens another step, keeping what was typed. */
  onGo: (step: GuideStep) => void;
  /** Adds a section the guide does not ask for. */
  onAddMore: (section: ListSectionId) => void;
  onEditPage: () => void;
  /** Leads to the form with all sections. */
  onClose: () => void;
  onDownload: () => void;
  downloading: boolean;
  onShare: () => void;
}) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  // Beside the form from Tailwind's `xl`; elsewhere the page is not even asked for until it is looked at
  const wide = useMediaQuery("(min-width: 80rem)", undefined, { getInitialValueInEffect: false });
  const [looking, setLooking] = useState(false);
  const place = GUIDE_STEPS.indexOf(step);
  const previous = GUIDE_STEPS[place - 1];
  const next = GUIDE_STEPS[place + 1];

  const beside = (left: ReactNode) => (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <Paper withBorder radius="lg" p={{ base: "md", sm: "lg" }} className="min-w-0">
        {left}
      </Paper>
      {(wide || step === "ready") && (
        <div className="min-w-0 xl:sticky xl:top-28 xl:max-h-[calc(100vh-8rem)] xl:overflow-y-auto" role="region" aria-label={tr("resumeEditor.previewTitle")} tabIndex={0}>
          <LivePage look={look} />
        </div>
      )}
    </div>
  );

  return (
    <Stack gap="md">
      <Group justify="space-between" gap="xs">
        <Text size="sm" c="dimmed">
          {tr("guide.intro")}
        </Text>
        <Button variant="subtle" color="gray" size="xs" onClick={onClose}>
          {tr("guide.close")}
        </Button>
      </Group>
      <Steps step={step} onGo={onGo} />
      {step === "ready" ? (
        beside(
          <Ready
            look={look}
            onGo={onGo}
            onAddMore={onAddMore}
            onEditPage={onEditPage}
            onDownload={onDownload}
            downloading={downloading}
            onShare={onShare}
          />,
        )
      ) : (
        beside(
          <Stack gap="lg">
            <Alert color="gray" variant="light">
              <Text size="sm">{tr(`guide.hints.${step}`)}</Text>
            </Alert>
            <SectionForm key={step} id={step} />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
              {previous && (
                <Button
                  variant="subtle"
                  color="gray"
                  leftSection={<ArrowLeft size={16} />}
                  onMouseDown={keepInField}
                  onClick={() => onGo(previous)}
                  className="sm:mr-auto"
                >
                  {tr("guide.back")}
                </Button>
              )}
              {!wide && (
                <Button variant="default" leftSection={<Eye size={16} />} onClick={() => setLooking(true)}>
                  {tr("guide.look")}
                </Button>
              )}
              {next && (
                <Button
                  variant={isStepDone(content, step) ? "filled" : "default"}
                  rightSection={<ArrowRight size={16} />}
                  onMouseDown={keepInField}
                  onClick={() => onGo(next)}
                >
                  {step !== "basics" && !isStepDone(content, step)
                    ? tr("guide.skip")
                    : tr("profileEditor.sectionNav.next", { section: tr(`guide.steps.${next}`) })}
                </Button>
              )}
            </div>
          </Stack>,
        )
      )}
      <Drawer opened={looking} onClose={() => setLooking(false)} position="bottom" size="90%" title={tr("resumeEditor.previewTitle")}>
        <LivePage look={look} />
      </Drawer>
    </Stack>
  );
}

/** The end of the guide: how it looks, the file, and what would make it better. */
function Ready({
  look,
  onGo,
  onAddMore,
  onEditPage,
  onDownload,
  downloading,
  onShare,
}: Pick<
  Parameters<typeof ProfileGuide>[0],
  "look" | "onGo" | "onAddMore" | "onEditPage" | "onDownload" | "downloading" | "onShare"
>) {
  const { tr, locale } = useProfileT();
  const { chosen, chooseTemplate } = look;
  const { content } = useResumeDocument();
  const advice = adviceFor(content);
  const more = MORE_SECTIONS.filter((id) => !hasSection(content, id));

  return (
    <Stack gap="lg">
      <div>
        <Title order={2} size="h3">
          {tr(advice.length === 0 ? "guide.ready.title" : "guide.ready.almost")}
        </Title>
        <Text size="sm" c="dimmed" mt={4}>
          {tr("guide.ready.text")}
        </Text>
      </div>
      <Group gap="xs">
        <Button leftSection={<FileDown size={16} />} onClick={onDownload} loading={downloading} disabled={!chosen}>
          {tr("resumeEditor.downloadPdf")}
        </Button>
        <Button variant="default" leftSection={<Share2 size={16} />} onClick={onShare}>
          {tr("share.action")}
        </Button>
        <Button variant="default" leftSection={<Pencil size={16} />} onClick={onEditPage}>
          {tr("guide.ready.editPage")}
        </Button>
      </Group>
      {advice.length > 0 && (
        <Stack gap="xs">
          <Title order={3} size="h5">
            {tr("guide.ready.advice")}
          </Title>
          <Stack gap={4} align="stretch">
            {advice.map((id) => (
              <Button
                key={id}
                variant="light"
                justify="space-between"
                rightSection={<ArrowRight size={16} />}
                onClick={() => onGo(stepOfAdvice(id))}
              >
                {tr(`guide.advice.${id}`)}
              </Button>
            ))}
          </Stack>
        </Stack>
      )}
      {more.length > 0 && (
        <Stack gap="xs">
          <Title order={3} size="h5">
            {tr("guide.ready.more")}
          </Title>
          <Group gap="xs">
            {more.map((id) => (
              <Button key={id} variant="default" size="sm" leftSection={<Plus size={14} />} onClick={() => onAddMore(id)}>
                {tr(`profileEditor.sections.${id}.title`)}
              </Button>
            ))}
          </Group>
        </Stack>
      )}
      {chosen && (
        <Stack gap="xs">
          <Title order={3} size="h5">
            {tr("resumeEditor.templateLabel")}
          </Title>
          <FoldedTemplatePicker templates={chosen.templates} value={chosen.template.id} locale={locale} onChange={chooseTemplate} />
          <CompareTemplates look={look} content={content} />
        </Stack>
      )}
    </Stack>
  );
}
