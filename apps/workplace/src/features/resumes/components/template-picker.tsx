import { Stack, Text, UnstyledButton } from "@mantine/core";
import { Check } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";
import { templateText, type CatalogTemplate } from "../model/settings";

/** The renderer's templates as cards, named in the interface language. */
export function TemplatePicker({
  templates,
  value,
  locale,
  onChange,
}: {
  templates: CatalogTemplate[];
  value: string;
  locale: string;
  onChange: (templateId: string) => void;
}) {
  return (
    <Stack gap="xs" role="radiogroup">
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
