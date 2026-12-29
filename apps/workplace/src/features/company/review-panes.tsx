import { useEffect, useState } from "react";
import { Alert, Button, SegmentedControl, Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { PageLoader } from "../../components/page-loader";
import { useProfileT } from "../profile-data/i18n";
import { ResumePreview, type LaidOutPage } from "../resumes/components/resume-preview";
import { useTemplateChoice } from "../resumes/components/use-template-choice";
import { RevisionChanges } from "./revision-changes";
import { comparedResume, type SectionDiff } from "./revision-diff";
import { changedMarks } from "./revision-marks";

const LOOK = { added: "bg-green-300/40", changed: "bg-yellow-300/45" };

function MarkedPage({
  page,
  sections,
  onUnseen,
}: {
  page: LaidOutPage;
  sections: SectionDiff[];
  /** How many of the changes this page has no place for. */
  onUnseen: (count: number) => void;
}) {
  const { shown, unseen } = changedMarks(sections, page.marks);
  useEffect(() => onUnseen(unseen), [onUnseen, unseen]);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {shown.map(({ kind, left, top, width, height }, index) => (
        <div
          key={index}
          className={`absolute rounded-sm mix-blend-multiply ${LOOK[kind]}`}
          style={{ left, top, width, height }}
        />
      ))}
    </div>
  );
}

/** The resume of the employee as it prints, with what is different marked on it. */
function WholeResume({ content, sections }: { content: unknown; sections: SectionDiff[] | undefined }) {
  const { tr } = useProfileT();
  const { failed, retry, chosen } = useTemplateChoice();
  const [unseen, setUnseen] = useState(0);
  if (failed) {
    return (
      <Alert color="red" title={tr("templates.loadFailed")}>
        <Button size="xs" variant="light" color="red" onClick={retry}>
          {tr("templates.retry")}
        </Button>
      </Alert>
    );
  }
  if (!chosen) {
    return (
      <PageLoader />
    );
  }
  return (
    <Stack gap="xs">
      {sections && sections.length > 0 && (
        <Text size="sm" c="dimmed">
          <span className="rounded-sm bg-green-100 px-1 text-green-800">{tr("company.revision.kinds.added")}</span>{" "}
          <span className="rounded-sm bg-yellow-100 px-1 text-yellow-900">{tr("company.revision.kinds.changed")}</span>{" "}
          {unseen > 0 && tr("company.reviewing.unseen", { count: unseen })}
        </Text>
      )}
      <ResumePreview
        templateId={chosen.request.templateId}
        settings={chosen.request.settings}
        data={comparedResume(content)}
        title={tr("resumeEditor.previewTitle")}
        failedText={tr("resumeEditor.previewFailed")}
        overlay={(page) => <MarkedPage page={page} sections={sections ?? []} onUnseen={setUnseen} />}
      />
    </Stack>
  );
}

/**
 * What an employee sent, for a manager who decides on it: what is different and the whole resume, side by side where
 * there is room, else one at a time. Without `sections` there is nothing to compare it with, and only the resume shows.
 */
export function ReviewPanes({ content, sections }: { content: unknown; sections: SectionDiff[] | undefined }) {
  const { tr } = useProfileT();
  const wide = useMediaQuery("(min-width: 80rem)", true, { getInitialValueInEffect: false });
  const [view, setView] = useState("changes");
  const whole = <WholeResume content={content} sections={sections} />;
  if (!sections) return <div className="max-w-[900px]">{whole}</div>;
  const changes =
    sections.length > 0 ? <RevisionChanges sections={sections} /> : <Text>{tr("company.revision.same")}</Text>;
  if (wide) {
    return (
      <div className="grid grid-cols-2 items-start gap-6">
        {changes}
        <section aria-label={tr("company.reviewing.whole")}>{whole}</section>
      </div>
    );
  }
  return (
    <>
      <SegmentedControl
        value={view}
        onChange={setView}
        data={[
          { value: "changes", label: tr("company.reviewing.changes") },
          { value: "whole", label: tr("company.reviewing.whole") },
        ]}
        aria-label={tr("company.reviewing.view")}
        className="self-start"
      />
      {view === "changes" ? changes : whole}
    </>
  );
}
