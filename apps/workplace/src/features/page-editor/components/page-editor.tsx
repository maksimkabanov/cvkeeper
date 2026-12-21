import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { Alert, Button, Center, Drawer, Group, Loader, Stack, Text } from "@mantine/core";
import { LayoutTemplate } from "lucide-react";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import type { SectionId } from "../../profile-data/components/sections";
import { useProfileT } from "../../profile-data/i18n";
import { sectionItemCount } from "../../profile-data/model/employer-projects";
import { ResumePreview, type LaidOutPage } from "../../resumes/components/resume-preview";
import { TemplatePicker } from "../../resumes/components/template-picker";
import { TemplateSettings } from "../../resumes/components/template-settings";
import { useTemplateChoice } from "../../resumes/components/use-template-choice";
import { EditOverlay, TOOLBAR_HEIGHT } from "./edit-overlay";
import { useEntryActions, type Editing } from "./use-entry-actions";

export type PageEditorHandle = {
  /** Scrolls to a section, or adds the first entry of an empty one; `false` when it can do neither. */
  showSection: (id: SectionId) => boolean;
};

/**
 * The profile as the resume it prints to, edited by clicking what it shows.
 * It changes the same document as the form, through `ResumeFormProvider`. Not `active`
 * while the print dialog, which has the same choice of template, is open.
 */
export function PageEditor({ active, ref }: { active: boolean; ref?: Ref<PageEditorHandle> }) {
  const { tr, locale } = useProfileT();
  const { content } = useResumeDocument();
  const { failed, retry, chosen, chooseTemplate, chooseSetting } = useTemplateChoice(active);
  const [choosing, setChoosing] = useState(false);
  const [editing, setEditing] = useState<Editing>();
  const actions = useEntryActions(editing, setEditing);
  const box = useRef<HTMLDivElement>(null);
  const page = useRef<LaidOutPage>(undefined);

  useImperativeHandle(ref, () => ({
    showSection: (id) => {
      const mark = page.current?.marks.find((candidate) => candidate.path === id);
      if (!page.current || !box.current) return false;
      const { top, width } = box.current.getBoundingClientRect();
      if (mark) {
        window.scrollBy({ top: top + mark.top - TOOLBAR_HEIGHT, behavior: "smooth" });
        return true;
      }
      if (id === "basics" || sectionItemCount(content, id) > 0) return false;
      // In sight until the page shows the entry: only the template knows where it goes
      const inSight = Math.max(0, TOOLBAR_HEIGHT - top) + 64;
      actions.add({ path: [id] }, { left: width / 4, top: inSight, width: width / 2, height: 0 });
      return true;
    },
  }));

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
      <Center py="xl">
        <Loader />
      </Center>
    );
  }

  return (
    <Stack gap="sm">
      <Group justify="space-between" gap="xs">
        <Text size="sm" c="dimmed">
          {tr("profileEditor.page.hint")}
        </Text>
        <Button
          variant="default"
          size="xs"
          leftSection={<LayoutTemplate size={14} />}
          onClick={() => setChoosing(true)}
        >
          {tr("profileEditor.page.template")}
        </Button>
      </Group>
      <Drawer
        opened={choosing}
        onClose={() => setChoosing(false)}
        position="right"
        size="sm"
        title={tr("profileEditor.page.template")}
        // The page stays in sight: it shows what each choice does
        overlayProps={{ backgroundOpacity: 0.1 }}
      >
        <Stack gap="lg">
          <TemplatePicker
            templates={chosen.templates}
            value={chosen.template.id}
            locale={locale}
            onChange={chooseTemplate}
          />
          <TemplateSettings
            template={chosen.template}
            shown={chosen.shown}
            onChange={chooseSetting}
          />
        </Stack>
      </Drawer>
      <div ref={box}>
        <ResumePreview
          templateId={chosen.request.templateId}
          settings={chosen.request.settings}
          // As it is, blanks included: the marks count every item of a list
          data={content}
          title={tr("resumeEditor.previewTitle")}
          failedText={tr("resumeEditor.previewFailed")}
          overlay={(laidOut) => {
            page.current = laidOut;
            return <EditOverlay page={laidOut} editing={editing} actions={actions} />;
          }}
        />
      </div>
    </Stack>
  );
}
