import type { ReactNode } from "react";
import { Button, Menu, Text } from "@mantine/core";
import { ChevronDown, FileJson, Plus } from "lucide-react";
import { PickFile } from "../../../components/pick-file";
import { useProfileT } from "../i18n";
import type { PdfImportAction } from "./pdf-import";

/** The one button that adds a profile: blank, from a file of JSON or from a PDF. */
export function NewProfileMenu({
  pdf,
  onBlank,
  onJson,
}: {
  /** Left out while a PDF cannot be read, or one is being read. */
  pdf: PdfImportAction | undefined;
  onBlank: () => void;
  onJson: (file: File) => void;
}) {
  const { tr } = useProfileT();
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
    <PickFile onPick={onJson} accept="application/json,.json">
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
            {item(
              tr("profiles.start.blank.title"),
              tr("profiles.start.blank.text"),
              <Plus size={18} />,
              onBlank,
            )}
            {pdf && item(pdf.label, tr("profiles.start.pdf.text"), pdf.icon, pdf.open)}
            {item(
              tr("profiles.start.json.title"),
              tr("profiles.start.json.text"),
              <FileJson size={18} />,
              pickJson,
            )}
          </Menu.Dropdown>
        </Menu>
      )}
    </PickFile>
  );
}
