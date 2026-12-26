import type { ReactNode } from "react";
import { Button, Menu, Text } from "@mantine/core";
import { ChevronDown, Files, Plus } from "lucide-react";
import { PickFile } from "../../../components/pick-file";
import { useJsonTools } from "../../profile-json/use-json-tools";
import { useProfileT } from "../i18n";
import type { PdfImportAction } from "./pdf-import";

/** The one button that adds a profile: from a PDF, from scratch or, for who has the tools for it, from a file of JSON. */
export function NewProfileMenu({
  pdf,
  onBlank,
  onJson,
  onMany,
}: {
  /** Left out while a PDF cannot be read, or one is being read. */
  pdf: PdfImportAction | undefined;
  onBlank: () => void;
  onJson: (file: File) => void;
  /** Many files at once, for who works on the profiles of a company. */
  onMany?: () => void;
}) {
  const { tr, locale } = useProfileT();
  const jsonTools = useJsonTools();
  const jsonText = jsonTools?.jsonTexts(locale);
  const item = (title: string, text: string, icon: ReactNode, onClick: () => void) => (
    <Menu.Item leftSection={icon} onClick={onClick}>
      <Text size="sm" fw={500}>
        {title}
      </Text>
      <Text size="xs" c="dimmed">
        {text}
      </Text>
    </Menu.Item>
  );
  return (
    // Around the menu: a closed menu takes its items away, and the file chosen after that would be lost
    <PickFile onPick={onJson} accept={jsonTools?.JSON_FILES ?? ""}>
      {({ onClick: pickJson }) => (
        <Menu position="bottom-end" withinPortal shadow="md">
          <Menu.Target>
            <Button
              leftSection={<Plus size={16} />}
              rightSection={<ChevronDown size={16} />}
              loading={pdf?.loading}
              className="max-md:flex-1"
            >
              {tr("workplace.profiles.new")}
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            {pdf && item(pdf.label, tr("profiles.start.pdf.text"), pdf.icon, pdf.open)}
            {item(
              tr("profiles.start.blank.title"),
              tr("profiles.start.blank.text"),
              <Plus size={18} />,
              onBlank,
            )}
            {jsonTools &&
              jsonText &&
              item(jsonText("menu.start"), jsonText("menu.startText"), <jsonTools.JsonIcon size={18} />, pickJson)}
            {onMany &&
              item(tr("company.uploads.title"), tr("company.uploads.menuText"), <Files size={18} />, onMany)}
          </Menu.Dropdown>
        </Menu>
      )}
    </PickFile>
  );
}
