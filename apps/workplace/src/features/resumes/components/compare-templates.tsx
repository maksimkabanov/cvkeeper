import { useState } from "react";
import { Button, Group, Text } from "@mantine/core";
import { Check, Columns3 } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import { templateText } from "../model/settings";
import { ResumePreview } from "./resume-preview";
import { ResumeStrip, StripWindow } from "./resume-strip";
import type { useLook } from "./use-template-choice";

/** Opens the user's own resume in every template, to choose one by eye. Closing it changes nothing. */
export function CompareTemplates({
  look: { chosen, requestWith, chooseTemplate },
  content,
}: {
  look: ReturnType<typeof useLook>;
  content: JsonResume;
}) {
  const { tr, locale } = useProfileT();
  const [opened, setOpened] = useState(false);
  if (!chosen || chosen.templates.length < 2) return null;
  const { template, templates } = chosen;

  return (
    <>
      <Button
        variant="default"
        leftSection={<Columns3 size={16} />}
        onClick={() => setOpened(true)}
        className="self-start pointer-coarse:h-10"
      >
        {tr("templates.compare")}
      </Button>
      <StripWindow opened={opened} title={tr("templates.compare")} onClose={() => setOpened(false)}>
        <ResumeStrip
          label={tr("resumeEditor.templateLabel")}
          // The chosen one first, with the others to compare beside it
          items={[template, ...templates.filter(({ id }) => id !== template.id)].map((one) => {
            const { name, description } = templateText(one, locale);
            const request = requestWith(one.id);
            return {
              id: one.id,
              name,
              heading: (
                <Group justify="space-between" wrap="nowrap" gap="sm">
                  <div className="min-w-0">
                    <Text fw={600} size="sm" truncate>
                      {name}
                    </Text>
                    <Text size="xs" c="dimmed" truncate title={description}>
                      {description}
                    </Text>
                  </div>
                  {one.id === template.id ? (
                    <Text size="sm" fw={600} className="flex h-9 shrink-0 items-center gap-1.5 text-primary">
                      <Check size={16} aria-hidden />
                      {tr("templates.chosen")}
                    </Text>
                  ) : (
                    <Button
                      variant="light"
                      className="shrink-0 pointer-coarse:h-10"
                      aria-label={`${tr("templates.choose")}: ${name}`}
                      onClick={() => {
                        chooseTemplate(one.id);
                        setOpened(false);
                      }}
                    >
                      {tr("templates.choose")}
                    </Button>
                  )}
                </Group>
              ),
              pages: request && (
                <ResumePreview
                  {...request}
                  data={content}
                  title={`${tr("resumeEditor.previewTitle")}: ${name}`}
                  failedText={tr("resumeEditor.previewFailed")}
                />
              ),
            };
          })}
        />
      </StripWindow>
    </>
  );
}
