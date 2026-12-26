import { ColorInput, SegmentedControl, Select, Stack, Switch, Text } from "@mantine/core";
import { useCompany } from "../../company/use-company";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import {
  FONT_NAMES,
  LANGUAGE_NAMES,
  offers,
  RESUME_FONTS,
  RESUME_LANGUAGES,
  type CatalogTemplate,
  type ResumeFont,
  type ResumeLanguage,
  type ResumeSettings,
  type ShownSettings,
} from "../model/settings";
import { SectionOrder } from "./section-order";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** The settings the template offers, with the values the preview shows. */
export function TemplateSettings({
  template,
  shown,
  content,
  anonymous = false,
  onChange,
}: {
  template: CatalogTemplate;
  shown: ShownSettings;
  /** The resume shown, for the sections it has. */
  content: JsonResume | undefined;
  /** The company stands above it in any case. */
  anonymous?: boolean;
  onChange: <K extends keyof ResumeSettings>(key: K, value: ResumeSettings[K]) => void;
}) {
  const { tr } = useProfileT();
  const { namedBrand } = useCompany();
  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">
        {tr("resumeEditor.settingsTitle")}
      </Text>
      <Select
        label={tr("resumeEditor.font")}
        data={RESUME_FONTS.map((font) => ({ value: font, label: FONT_NAMES[font] }))}
        value={shown.font}
        onChange={(value) => value && onChange("font", value as ResumeFont)}
        allowDeselect={false}
      />
      {offers(template, "accentColor") && (
        <ColorInput
          label={tr("resumeEditor.accentColor")}
          format="hex"
          eyeDropperButtonProps={{ "aria-label": tr("resumeEditor.pickFromScreen") }}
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
        label={tr("resumeEditor.showDuration")}
        description={tr("resumeEditor.showDurationHint")}
        checked={shown.showDuration}
        onChange={(event) => onChange("showDuration", event.currentTarget.checked)}
      />
      <Switch
        label={tr("resumeEditor.smartPageBreaks")}
        description={tr("resumeEditor.smartPageBreaksHint")}
        checked={shown.smartPageBreaks}
        onChange={(event) => onChange("smartPageBreaks", event.currentTarget.checked)}
      />
      <Switch
        label={tr("resumeEditor.showFooter")}
        description={tr("resumeEditor.showFooterHint")}
        checked={shown.showFooter ?? (anonymous || namedBrand !== undefined)}
        onChange={(event) => onChange("showFooter", event.currentTarget.checked)}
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
      {content && (
        <SectionOrder
          order={shown.sectionOrder}
          content={content}
          onChange={(order) => onChange("sectionOrder", order)}
        />
      )}
    </Stack>
  );
}
