import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { Alert, Button, Stack } from "@mantine/core";
import { PageLoader } from "../../../components/page-loader";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import type { SectionId } from "../../profile-data/components/sections";
import { useProfileT } from "../../profile-data/i18n";
import { CompareTemplates } from "../../resumes/components/compare-templates";
import { ResumePreview, type LaidOutPage } from "../../resumes/components/resume-preview";
import { LookDrawer } from "../../resumes/components/look-drawer";
import { FoldedTemplatePicker } from "../../resumes/components/template-picker";
import { TemplateSettings } from "../../resumes/components/template-settings";
import type { useLook } from "../../resumes/components/use-template-choice";
import type { BasicsPart } from "../model/missing";
import { toolbarHeight } from "../toolbar-height";
import { AddSection } from "./add-section";
import { EditOverlay } from "./edit-overlay";
import { PageForm } from "./page-form";
import { usePageEditing } from "./use-page-editing";

export type PageEditorHandle = {
  /** Scrolls to a section; `false` when the page does not show it. */
  showSection: (id: SectionId) => boolean;
  /** Adds an entry to the end of a section; `false` before the page is laid out. */
  addTo: (id: SectionId) => boolean;
  /** Opens the template and its settings beside the page. */
  openLook: () => void;
};

/**
 * The profile as the resume it prints to, edited by clicking what it shows.
 * It changes the same document as the form, through `ResumeFormProvider`.
 */
export function PageEditor({
  look,
  startAt,
  onAddSection,
  ref,
}: {
  look: ReturnType<typeof useLook>;
  /** The section to scroll to once the page is laid out. */
  startAt: SectionId;
  /** Adds the first entry of a section, as the menu of sections does. */
  onAddSection: (id: SectionId) => void;
  ref?: Ref<PageEditorHandle>;
}) {
  const { failed, retry, chosen, chooseTemplate, chooseSettings } = look;
  const { tr, locale } = useProfileT();
  const { content } = useResumeDocument();
  const [choosing, setChoosing] = useState(false);
  const page = usePageEditing();
  const box = useRef<HTMLDivElement>(null);
  const laidOut = useRef<LaidOutPage>(undefined);

  const showSection = (id: SectionId, behavior: ScrollBehavior) => {
    const mark = laidOut.current?.marks.find((candidate) => candidate.path === id);
    if (!mark || !box.current) return false;
    const { top } = box.current.getBoundingClientRect();
    window.scrollBy({ top: top + mark.top - toolbarHeight(), behavior });
    return true;
  };

  useImperativeHandle(ref, () => ({
    showSection: (id) => showSection(id, "smooth"),
    addTo: (id) => {
      if (!laidOut.current) return false;
      page.add([id]);
      return true;
    },
    openLook: () => {
      // On phones the page starts so low that the settings would cover all of it
      const below = (box.current?.getBoundingClientRect().top ?? 0) - toolbarHeight() - 8;
      if (below > window.innerHeight * 0.3) window.scrollBy({ top: below });
      setChoosing(true);
    },
  }));

  /** Edits a part of the basics the page does not show yet. */
  const addPart = (part: BasicsPart) => {
    if (part === "profiles") page.add(["basics", "profiles"]);
    else if (part === "summary") page.edit({ path: "basics.summary" });
    else page.edit({ path: "basics", focus: ["basics", ...(part === "location" ? ["location", "city"] : [part])] });
  };

  if (failed) {
    return (
      <Alert color="red" title={tr("templates.loadFailed")} maw={600}>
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
    <Stack gap="sm">
      {chosen.shown.showPhoto && /^https?:/i.test(content.basics?.image ?? "") && (
        <Alert color="yellow">{tr("profileEditor.page.photoLink")}</Alert>
      )}
      <LookDrawer covered opened={choosing} onClose={() => setChoosing(false)}>
        <Stack gap="lg">
          <FoldedTemplatePicker
            templates={chosen.templates}
            value={chosen.template.id}
            locale={locale}
            onChange={chooseTemplate}
          />
          <CompareTemplates look={look} content={content} />
          <TemplateSettings
            template={chosen.template}
            shown={chosen.shown}
            content={content}
            onChange={chooseSettings}
          />
        </Stack>
      </LookDrawer>
      <div ref={box}>
        <ResumePreview
          templateId={chosen.request.templateId}
          settings={chosen.request.settings}
          // As it is, blanks included: the marks count every item of a list
          data={content}
          title={tr("resumeEditor.previewTitle")}
          failedText={tr("resumeEditor.previewFailed")}
          overlay={(shown) => {
            laidOut.current = shown;
            return (
              <EditOverlay
                {...page}
                page={shown}
                // The basics are the top of the page, where it opens anyway
                onFirstShown={() => {
                  if (startAt !== "basics") showSection(startAt, "instant");
                }}
              />
            );
          }}
        />
      </div>
      <PageForm {...page} />
      <div className="flex justify-center">
        <AddSection
          showsPhoto={chosen.template.settings.showPhoto !== undefined && chosen.shown.showPhoto === true}
          onAddPart={addPart}
          onAddSection={onAddSection}
        />
      </div>
    </Stack>
  );
}
