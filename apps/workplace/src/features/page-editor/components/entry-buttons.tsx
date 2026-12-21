import type { ReactNode } from "react";
import { ActionIcon, Group, Tooltip } from "@mantine/core";
import { ChevronDown, ChevronUp, FolderPlus, MapPin, Plus, Tag, Trash2 } from "lucide-react";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { useProfileT } from "../../profile-data/i18n";
import { pathKey, type Path } from "../../profile-data/model/types";
import { canAdd, movedIndex, placeOf, type EntryList } from "../../profile-data/model/entries";
import type { Box } from "../model/marks";
import { targetOf } from "../model/target";
import type { EntryActions } from "./use-entry-actions";

/** The key of the text that offers one more entry of a list. */
export const addLabelOf = (list: EntryList) =>
  list.path[0] === "basics"
    ? "profileEditor.sections.basics.addProfile"
    : list.workId
      ? "profileEditor.sections.work.addProject"
      : `profileEditor.sections.${list.path[0]}.add`;

/** What can be done with an entry as a whole, or with the section or the basics at `path`. */
export function EntryButtons({
  path,
  box,
  actions,
  disabled = false,
  adds = true,
  size = "md",
}: {
  /** A path of `entryPathOf`. */
  path: Path;
  /** Where it is on the page: a new entry opens under it. */
  box: Box;
  actions: EntryActions;
  /** The page is older than the document, so `path` may be another entry. */
  disabled?: boolean;
  /** Whether "+" is among them; `false` when a button of its own stands beside. */
  adds?: boolean;
  size?: "md" | "lg";
}) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();

  const button = (
    label: string,
    icon: ReactNode,
    onClick: () => void,
    { off = false, color = "gray" } = {},
  ) => (
    <Tooltip label={label} openDelay={300} withArrow>
      <ActionIcon
        variant="subtle"
        color={color}
        size={size}
        onClick={onClick}
        disabled={disabled || off}
        aria-label={label}
        className="data-disabled:bg-transparent data-disabled:opacity-30"
      >
        {icon}
      </ActionIcon>
    </Tooltip>
  );
  const below: Box = { ...box, top: box.top + box.height, height: 0 };
  const addButton = (label: string, icon: ReactNode, list: EntryList, after?: number) =>
    button(tr(label), icon, () => actions.add(list, below, after), { off: !canAdd(content, list) });

  if (path[0] === "basics" && path.length === 1) {
    return (
      <Group gap={0} wrap="nowrap">
        {button(tr("profileEditor.sections.basics.location"), <MapPin size={15} />, () =>
          actions.edit({ ...box, path: "basics.location", fields: [] }),
        )}
        {addButton("profileEditor.sections.basics.addProfile", <Plus size={16} />, {
          path: ["basics", "profiles"],
        })}
      </Group>
    );
  }

  const place = placeOf(content, path);
  if (!place) {
    return path.length === 1
      ? addButton(`profileEditor.sections.${path[0]}.add`, <Plus size={16} />, { path })
      : null;
  }

  const { list, index } = place;
  const key = pathKey(path);
  const workId = list.path[0] === "work" ? content.work?.[index]?.id : undefined;
  const hasTags = targetOf({ path: key, fields: [] }, content)?.allFields.some(
    (field) => field.key === "keywords",
  );
  const canMove = (by: number) => movedIndex(content, list, index, by) !== undefined;

  return (
    <Group gap={0} wrap="nowrap">
      {hasTags &&
        button(tr("profileEditor.page.tags"), <Tag size={14} />, () =>
          actions.edit({ ...box, path: key, fields: ["keywords"] }),
        )}
      {workId &&
        addButton("profileEditor.sections.work.addProject", <FolderPlus size={15} />, {
          path: ["projects"],
          workId,
        })}
      {adds && addButton(addLabelOf(list), <Plus size={16} />, list, index)}
      {button(
        tr("profileEditor.array.moveUp"),
        <ChevronUp size={16} />,
        () => actions.move(list, index, -1),
        { off: !canMove(-1) },
      )}
      {button(
        tr("profileEditor.array.moveDown"),
        <ChevronDown size={16} />,
        () => actions.move(list, index, 1),
        { off: !canMove(1) },
      )}
      {button(
        tr("profileEditor.array.remove"),
        <Trash2 size={15} />,
        () => actions.remove(list, index),
        { color: "red" },
      )}
    </Group>
  );
}
