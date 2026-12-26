import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Button, Center, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import { LayoutTemplate } from "lucide-react";
import { useCompany } from "../features/company/use-company";
import { usePageTitle } from "../features/page-title/use-page-title";
import { useProfileT } from "../features/profile-data/i18n";
import { preferenceOf, setPreference } from "../features/preferences/preferences";
import { sampleResume, templateCatalog } from "../features/resumes/api";
import { useProfilePrint } from "../features/resumes/components/profile-print-dialog";
import { useTemplateForProfile } from "../features/resumes/components/use-template-for-profile";
import { ResumePreview } from "../features/resumes/components/resume-preview";
import { TemplateChips, TemplatePicker } from "../features/resumes/components/template-picker";
import { templateText, type CatalogTemplate } from "../features/resumes/model/settings";
import { SectionErrorBoundary } from "../features/error-reports/section-error-boundary";

type Loaded = { templates: CatalogTemplate[]; sample: object };

/**
 * The renderer's templates, each shown with the renderer's sample resume in
 * its default settings. The chosen template is kept in `?template=`.
 */
export function TemplatesPage() {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("templates.title"));
  const print = useProfilePrint();
  const forProfile = useTemplateForProfile();
  const { mayEdit } = useCompany();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loaded, setLoaded] = useState<Loaded>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    Promise.all([templateCatalog(), sampleResume()])
      .then(([templates, sample]) => setLoaded({ templates, sample }))
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const templates = loaded?.templates ?? [];
  const template =
    templates.find((t) => t.id === searchParams.get("template")) ?? templates[0];

  const picker = template && {
    templates,
    value: template.id,
    locale,
    onChange: (templateId: string) => setSearchParams({ template: templateId }, { replace: true }),
  };
  const applyIt = () => {
    if (!template) return;
    if (mayEdit) return forProfile.open(template.id);
    // Who only reads the profiles has no page of the editor: the print dialog opens with it.
    setPreference("print", { ...preferenceOf("print"), templateId: template.id });
    print.open();
  };

  return (
    // As in the resume editor: on wide screens the page fills the viewport and
    // the list and the preview scroll on their own.
    <Stack gap="lg" className="lg:h-[calc(100dvh-3rem)]">
      {print.dialog}
      {forProfile.dialog}
      <div className="shrink-0">
        <Title order={1} size="h2">{tr("templates.title")}</Title>
        <Text c="dimmed" mt={4} className="max-lg:hidden">
          {tr("templates.description")}
        </Text>
      </div>

      {failed ? (
        <Alert color="red" title={tr("templates.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={load}>
            {tr("templates.retry")}
          </Button>
        </Alert>
      ) : !loaded || !template || !picker ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)]">
          <div className="lg:hidden">
            <TemplateChips {...picker} />
          </div>
          <Stack gap="md" className="max-lg:hidden lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
            <Paper withBorder radius="lg" p="md">
              <TemplatePicker {...picker} />
            </Paper>
            <Button onClick={applyIt} leftSection={<LayoutTemplate size={16} />}>
              {tr("templates.use")}
            </Button>
          </Stack>

          <div
            // Scrolled with the arrow keys once in focus
            role="region"
            aria-label={tr("resumeEditor.previewTitle")}
            tabIndex={0}
            className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain"
          >
            <SectionErrorBoundary>
              <ResumePreview
                templateId={template.id}
                // The sample is in English: so are its headings and dates.
                settings={{ language: "en" }}
                data={loaded.sample}
                title={`${tr("templates.previewTitle")}: ${templateText(template, locale).name}`}
                failedText={tr("templates.previewFailed")}
              />
            </SectionErrorBoundary>
          </div>
          {/* In sight at any place of the example; the corner is for the feedback button */}
          <div className="sticky bottom-3 z-10 pr-14 lg:hidden">
            <Button fullWidth h={42} px="sm" className="shadow-lg max-[22rem]:[&_[data-position=left]]:hidden" onClick={applyIt} leftSection={<LayoutTemplate size={16} />}>
              {tr("templates.use")}
            </Button>
          </div>
        </div>
      )}
    </Stack>
  );
}
