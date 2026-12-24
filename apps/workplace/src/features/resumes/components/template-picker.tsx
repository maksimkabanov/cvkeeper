import { useState } from "react";
import { Stack, Text, UnstyledButton } from "@mantine/core";
import { Check } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";
import { useProfileT } from "../../profile-data/i18n";
import { templateText, type CatalogTemplate } from "../model/settings";
import { FoldButton } from "./fold-button";

type TemplatePickerProps = {
  templates: CatalogTemplate[];
  value: string;
  locale: string;
  onChange: (templateId: string) => void;
};

/**
 * The chosen template, with the others behind a button until one is picked.
 * A template that is gone from the catalog leaves nothing to fold to: all are shown.
 */
export function FoldedTemplatePicker({ templates, onChange, ...props }: TemplatePickerProps) {
  const { tr } = useProfileT();
  const [expanded, setExpanded] = useState(false);
  const chosen = templates.filter((template) => template.id === props.value);
  const foldable = chosen.length > 0 && templates.length > 1;
  return (
    <Stack gap={4} align="flex-start">
      <TemplatePicker
        {...props}
        templates={foldable && !expanded ? chosen : templates}
        onChange={(templateId) => {
          setExpanded(false);
          onChange(templateId);
        }}
      />
      {foldable && (
        <FoldButton expanded={expanded} onToggle={() => setExpanded(!expanded)}>
          {tr("resumeEditor.otherTemplates")}
        </FoldButton>
      )}
    </Stack>
  );
}

/** The renderer's templates as cards, named in the interface language. */
export function TemplatePicker({ templates, value, locale, onChange }: TemplatePickerProps) {
  const { tr } = useProfileT();
  return (
    <Stack gap="xs" w="100%" role="radiogroup" aria-label={tr("resumeEditor.templateLabel")}>
      {templates.map((template) => {
        const { name, description } = templateText(template, locale);
        const selected = template.id === value;
        return (
          <UnstyledButton
            key={template.id}
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(template.id)}
            className={cn(
              "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
              selected
                ? "border-primary bg-primary/5"
                : "border-border hover:bg-muted/50",
            )}
          >
            <span
              className="mt-1 size-3 shrink-0 rounded-full"
              style={{ background: template.settings.accentColor ?? "#9ca3af" }}
            />
            <span className="min-w-0 flex-1">
              <Text fw={600} size="sm">
                {name}
              </Text>
              <Text size="xs" c="dimmed">
                {description}
              </Text>
            </span>
            {selected && <Check className="size-4 shrink-0 text-primary" />}
          </UnstyledButton>
        );
      })}
    </Stack>
  );
}

/**
 * The templates by name alone, in rows that wrap, with the words about the chosen one below: on narrow screens the cards
 * would push the example they switch out of sight.
 */
export function TemplateChips({ templates, value, locale, onChange }: TemplatePickerProps) {
  const { tr } = useProfileT();
  const chosen = templates.find((template) => template.id === value);
  return (
    <Stack gap="xs">
      <div role="radiogroup" aria-label={tr("resumeEditor.templateLabel")} className="flex flex-wrap gap-2">
        {templates.map((template) => {
          const selected = template.id === value;
          return (
            <UnstyledButton
              key={template.id}
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(template.id)}
              className={cn(
                "flex h-10 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors",
                selected ? "border-primary bg-primary/5 font-semibold" : "border-border",
              )}
            >
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: template.settings.accentColor ?? "#9ca3af" }}
              />
              {templateText(template, locale).name}
            </UnstyledButton>
          );
        })}
      </div>
      {chosen && (
        <Text size="sm" c="dimmed">
          {templateText(chosen, locale).description}
        </Text>
      )}
    </Stack>
  );
}
