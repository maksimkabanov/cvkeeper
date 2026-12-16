import { ColorInput, SegmentedControl, Select, Stack, Switch, Text } from "@mantine/core";
import { useProfileT } from "../../profile-data/i18n";
import {
  LANGUAGE_NAMES,
  offers,
  RESUME_LANGUAGES,
  type CatalogTemplate,
  type ResumeLanguage,
  type ResumeSettings,
} from "../model/settings";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** The settings the template offers, with the values the preview shows. */
export function TemplateSettings({
  template,
  shown,
  onChange,
}: {
  template: CatalogTemplate;
  shown: Required<ResumeSettings>;
  onChange: <K extends keyof ResumeSettings>(key: K, value: ResumeSettings[K]) => void;
}) {
  const { tr } = useProfileT();
  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">
        {tr("resumeEditor.settingsTitle")}
      </Text>
      {offers(template, "accentColor") && (
        <ColorInput
          label={tr("resumeEditor.accentColor")}
          format="hex"
          value={shown.accentColor}
          swatches={["#1f2937", "#0f766e", "#1d4ed8", "#7c3aed", "#be123c", "#b45309"]}
          onChange={(value) => {
            if (HEX_COLOR.test(value)) onChange("accentColor", value.toLowerCase());
          }}
        />
      )}
      {offers(template, "tagStyle") && (
        <div>
          <Text size="sm" fw={500} mb={4}>
            {tr("resumeEditor.tagStyle")}
          </Text>
          <SegmentedControl
            fullWidth
            value={shown.tagStyle}
            onChange={(value) => onChange("tagStyle", value as "plain" | "pill")}
            data={[
              { value: "plain", label: tr("resumeEditor.tagStylePlain") },
              { value: "pill", label: tr("resumeEditor.tagStylePill") },
            ]}
          />
        </div>
      )}
      {offers(template, "showPhoto") && (
        <Switch
          label={tr("resumeEditor.showPhoto")}
          checked={shown.showPhoto}
          onChange={(event) => onChange("showPhoto", event.currentTarget.checked)}
        />
      )}
      <Switch
        label={tr("resumeEditor.showSkillLevel")}
        description={tr("resumeEditor.showSkillLevelHint")}
        checked={shown.showSkillLevel}
        onChange={(event) => onChange("showSkillLevel", event.currentTarget.checked)}
      />
      <Switch
        label={tr("resumeEditor.splitText")}
        description={tr("resumeEditor.splitTextHint")}
        checked={shown.splitText}
        onChange={(event) => onChange("splitText", event.currentTarget.checked)}
      />
      <Select
        label={tr("resumeEditor.language")}
        description={tr("resumeEditor.languageHint")}
        data={RESUME_LANGUAGES.map((language) => ({
          value: language,
          label: LANGUAGE_NAMES[language],
        }))}
        value={shown.language}
        onChange={(value) => value && onChange("language", value as ResumeLanguage)}
        allowDeselect={false}
      />
    </Stack>
  );
}
