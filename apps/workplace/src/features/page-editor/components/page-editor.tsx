import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { Alert, Button, Center, Drawer, Group, Loader, Stack, Text } from "@mantine/core";
import { LayoutTemplate } from "lucide-react";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import type { SectionId } from "../../profile-data/components/sections";
import { useProfileT } from "../../profile-data/i18n";
import { ResumePreview, type LaidOutPage } from "../../resumes/components/resume-preview";
import { TemplatePicker } from "../../resumes/components/template-picker";
import { TemplateSettings } from "../../resumes/components/template-settings";
import { useTemplateChoice } from "../../resumes/components/use-template-choice";
import type { Mark } from "../model/marks";
import { EditOverlay } from "./edit-overlay";

/** The toolbar of the editor sticks to the top and covers this much of the page. */
const TOOLBAR_HEIGHT = 96;

export type PageEditorHandle = {
  /** Scrolls to a section; `false` when the page does not show it. */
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
  const [editing, setEditing] = useState<Mark>();
  const box = useRef<HTMLDivElement>(null);
  const page = useRef<LaidOutPage>(undefined);

  useImperativeHandle(ref, () => ({
    showSection: (id) => {
      const mark = page.current?.marks.find((candidate) => candidate.path === id);
      if (!mark || !box.current) return false;
      const top = box.current.getBoundingClientRect().top + mark.top - TOOLBAR_HEIGHT;
      window.scrollBy({ top, behavior: "smooth" });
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
            return <EditOverlay page={laidOut} editing={editing} onEdit={setEditing} />;
          }}
        />
      </div>
    </Stack>
  );
}
