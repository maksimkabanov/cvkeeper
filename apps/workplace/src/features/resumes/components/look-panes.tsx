import { useRef, useState, type ReactNode } from "react";
import { Alert, Button, ModalBody, Paper, Stack, Text } from "@mantine/core";
import { PageLoader } from "../../../components/page-loader";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import { photoProblem } from "../model/photo-problem";
import { LookButton, LookDrawer } from "./look-drawer";
import { FoldedTemplatePicker } from "./template-picker";
import { TemplateSettings } from "./template-settings";
import type { useLook } from "./use-template-choice";

/**
 * The body of a window over the whole screen, a column as tall as it: the template and its settings beside the pages
 * (`children`). On wide screens both scroll on their own; on narrow ones the whole window scrolls, the pages come first
 * and the look is behind a button. `picker` stands above the template.
 */
export function LookPanes({
  look: { failed, retry, chosen, chooseTemplate, chooseSettings },
  content,
  anonymous = false,
  withoutPhoto = false,
  picker,
  options,
  drawerZIndex,
  children,
}: {
  look: ReturnType<typeof useLook>;
  /** The resume shown, for the sections it has. */
  content: JsonResume | undefined;
  /** Shown without what names the person. */
  anonymous?: boolean;
  /** The photo is cut from what is shown, as it is from every anonymous resume. */
  withoutPhoto?: boolean;
  picker?: ReactNode;
  /** More about what the pages show, above the template; on narrow screens in the panel with the look. */
  options?: ReactNode;
  drawerZIndex?: number;
  children: ReactNode;
}) {
  const { tr, locale } = useProfileT();
  const pages = useRef<HTMLDivElement>(null);
  /** The look is open over the pages, on a narrow screen. */
  const [choosing, setChoosing] = useState(false);

  // The preview shows it, but neither the PDF nor the readers of a link get it
  const photoIsLink =
    chosen &&
    !anonymous &&
    !withoutPhoto &&
    photoProblem(chosen.templates, chosen.request, content?.basics?.image) === "link";

  const templatePicker = chosen && (
    <FoldedTemplatePicker
      templates={chosen.templates}
      value={chosen.template.id}
      locale={locale}
      onChange={chooseTemplate}
    />
  );
  const templateSettings = chosen && (
    <TemplateSettings
      template={chosen.template}
      shown={chosen.shown}
      content={content}
      anonymous={anonymous}
      withoutPhoto={anonymous || withoutPhoto}
      onChange={chooseSettings}
    />
  );

  return (
    <>
      <ModalBody className="flex-1 pt-4 lg:min-h-0">
        {failed ? (
          <Alert color="red" title={tr("templates.loadFailed")} maw={600}>
            <Button size="xs" variant="light" color="red" onClick={retry}>
              {tr("templates.retry")}
            </Button>
          </Alert>
        ) : !chosen ? (
          <PageLoader />
        ) : (
          <div className="grid items-start gap-6 lg:h-full lg:grid-cols-[360px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:items-stretch">
            <Stack gap="md" className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
              {picker}
              {options && (
                <Paper withBorder radius="lg" p="md" className="max-lg:hidden">
                  {options}
                </Paper>
              )}
              <Paper withBorder radius="lg" p="md" className="max-lg:hidden">
                <Text fw={600} size="sm" mb="xs">
                  {tr("resumeEditor.templateLabel")}
                </Text>
                {templatePicker}
              </Paper>
              <Paper withBorder radius="lg" p="md" className="max-lg:hidden">
                {templateSettings}
              </Paper>
            </Stack>
            <div
              ref={pages}
              // Scrolled with the arrow keys once in focus
              role="region"
              aria-label={tr("resumeEditor.previewTitle")}
              tabIndex={0}
              className="scroll-mt-20 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain"
            >
              {photoIsLink && (
                <Alert color="yellow" mb="md">
                  {tr("profileEditor.page.photoLink")}
                </Alert>
              )}
              {children}
            </div>
          </div>
        )}
      </ModalBody>
      {chosen && (
        <>
          {/* With the look open, the end of the pages can still be scrolled out from under it */}
          {choosing && <div className="h-[55dvh] shrink-0 lg:hidden" />}
          <div className="sticky bottom-0 z-10 px-4 pb-4 lg:hidden">
            <LookButton
              template={chosen.template}
              shown={chosen.shown}
              locale={locale}
              onClick={() => {
                setChoosing(true);
                // Into the half the settings leave free; whoever has scrolled further keeps the place
                if ((pages.current?.getBoundingClientRect().top ?? 0) > 0) pages.current?.scrollIntoView();
              }}
            />
          </div>
          <LookDrawer opened={choosing} onClose={() => setChoosing(false)} zIndex={drawerZIndex}>
            <Stack gap="lg">
              {options}
              {templatePicker}
              {templateSettings}
            </Stack>
          </LookDrawer>
        </>
      )}
    </>
  );
}
