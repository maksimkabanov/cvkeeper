import { useState } from "react";
import { Button, Menu, NavLink } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { AlignLeft, Image, Link, MapPin, Plus, type LucideIcon } from "lucide-react";
import { Drawer } from "../../windows/windows";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import {
  SECTION_ICONS,
  type ListSectionId,
} from "../../profile-data/components/sections/definitions";
import { useProfileT } from "../../profile-data/i18n";
import { missingParts, type BasicsPart } from "../model/missing";

const PARTS: Record<BasicsPart, { icon: LucideIcon; label: string }> = {
  summary: { icon: AlignLeft, label: "profileEditor.fields.summary" },
  image: { icon: Image, label: "profileEditor.fields.image" },
  location: { icon: MapPin, label: "profileEditor.sections.basics.location" },
  profiles: { icon: Link, label: "profileEditor.sections.basics.profiles" },
};

/** Offers what the resume does not have yet: a menu, or on phones a panel from the bottom. */
export function AddSection({
  showsPhoto,
  onAddPart,
  onAddSection,
}: {
  showsPhoto: boolean;
  onAddPart: (part: BasicsPart) => void;
  onAddSection: (id: ListSectionId) => void;
}) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const narrow = useMediaQuery("(max-width: 48em)");
  const [opened, setOpened] = useState(false);

  const missing = missingParts(content, showsPhoto);
  const items = [
    ...missing.basics.map((part) => ({
      key: `basics.${part}`,
      icon: PARTS[part].icon,
      label: tr(PARTS[part].label),
      add: () => onAddPart(part),
    })),
    ...missing.sections.map((id) => ({
      key: id,
      icon: SECTION_ICONS[id],
      label: tr(`profileEditor.sections.${id}.title`),
      add: () => onAddSection(id),
    })),
  ];
  if (items.length === 0) return null;

  const title = tr("profileEditor.sectionNav.add");
  const button = (
    <Button
      variant="default"
      size="md"
      leftSection={<Plus size={18} />}
      onClick={narrow ? () => setOpened(true) : undefined}
      aria-haspopup={narrow ? "dialog" : "menu"}
      className="max-md:w-full"
    >
      {title}
    </Button>
  );

  if (!narrow) {
    return (
      <Menu position="top" shadow="md" width={260}>
        <Menu.Target>{button}</Menu.Target>
        <Menu.Dropdown className="max-h-[60vh] overflow-y-auto">
          {items.map(({ key, icon: Icon, label, add }) => (
            <Menu.Item key={key} leftSection={<Icon size={16} />} onClick={add}>
              {label}
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>
    );
  }
  return (
    <>
      {button}
      <Drawer
        opened={opened}
        onClose={() => setOpened(false)}
        position="bottom"
        title={title}
        // The focus goes to the fields of what was added
        returnFocus={false}
        styles={{ content: { height: "auto", maxHeight: "80dvh" } }}
      >
        {items.map(({ key, icon: Icon, label, add }) => (
          <NavLink
            key={key}
            component="button"
            type="button"
            leftSection={<Icon size={18} />}
            label={label}
            onClick={() => {
              setOpened(false);
              add();
            }}
            className="rounded-md"
            style={{ height: 48 }}
          />
        ))}
      </Drawer>
    </>
  );
}
