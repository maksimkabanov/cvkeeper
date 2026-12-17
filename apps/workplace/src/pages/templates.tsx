import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Button, Center, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import { Printer } from "lucide-react";
import { ProfileDataService } from "@repo/api-client";
import { usePageTitle } from "../features/page-title/use-page-title";
import { useProfileT } from "../features/profile-data/i18n";
import { sampleResume, templateCatalog } from "../features/resumes/api";
import { ResumePreview } from "../features/resumes/components/resume-preview";
import { TemplatePicker } from "../features/resumes/components/template-picker";
import { loadPrintChoice, savePrintChoice } from "../features/resumes/model/print-choice";
import { templateText, type CatalogTemplate } from "../features/resumes/model/settings";

type Loaded = { templates: CatalogTemplate[]; sample: object };

/**
 * The renderer's templates, each shown with the renderer's sample resume in
 * its default settings. The chosen template is kept in `?template=`.
 */
export function TemplatesPage() {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("templates.title"));
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loaded, setLoaded] = useState<Loaded>();
  const [failed, setFailed] = useState(false);
  const [opening, setOpening] = useState(false);

  /** Opens the print dialog with the template and the first profile. */
  const print = async (templateId: string) => {
    savePrintChoice({ ...loadPrintChoice(), templateId });
    setOpening(true);
    // Without a profile the list itself says that it is empty or failed to load.
    const first = await ProfileDataService.profileDataControllerFindPage().then(
      (page) => page.items[0],
      () => undefined,
    );
    navigate(first ? `/profiles?print=${first.id}` : "/profiles");
  };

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

  return (
    // As in the resume editor: on wide screens the page fills the viewport and
    // the list and the preview scroll on their own.
    <Stack gap="lg" className="lg:h-[calc(100dvh-3rem)]">
      <div className="shrink-0">
        <Title order={2}>{tr("templates.title")}</Title>
        <Text c="dimmed" mt={4}>
          {tr("templates.description")}
        </Text>
      </div>

      {failed ? (
        <Alert color="red" title={tr("templates.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={load}>
            {tr("templates.retry")}
          </Button>
        </Alert>
      ) : !loaded || !template ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : (
        <div className="grid gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)]">
          <Stack gap="md" className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
            <Paper withBorder radius="lg" p="md">
              <TemplatePicker
                templates={templates}
                value={template.id}
                locale={locale}
                onChange={(templateId) =>
                  setSearchParams({ template: templateId }, { replace: true })
                }
              />
            </Paper>
            <Button
              onClick={() => void print(template.id)}
              loading={opening}
              leftSection={<Printer size={16} />}
            >
              {tr("templates.use")}
            </Button>
          </Stack>

          <div className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
            <ResumePreview
              templateId={template.id}
              // The sample is in English: so are its headings and dates.
              settings={{ language: "en" }}
              data={loaded.sample}
              title={`${tr("templates.previewTitle")}: ${templateText(template, locale).name}`}
              failedText={tr("templates.previewFailed")}
            />
          </div>
        </div>
      )}
    </Stack>
  );
}
