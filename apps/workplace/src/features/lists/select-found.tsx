import { Button, Group } from "@mantine/core";
import { useProfileT } from "../profile-data/i18n";
import { addable, type Selected } from "./selection";

/** Selects all that was found, as far as the limit allows, in lists whose boxes are always there. */
export function SelectFound({
  selected,
  found,
  complete,
  max,
  disabled,
  onAdd,
  onClear,
}: {
  selected: Selected;
  found: string[];
  /** Whether all that was found is loaded. */
  complete?: boolean;
  max: number;
  disabled?: boolean;
  onAdd: (ids: string[]) => void;
  /** Left out where a bar has the button. */
  onClear?: () => void;
}) {
  const { tr } = useProfileT();
  const { ids, all } = addable(selected, found, max, complete);
  if (ids.length === 0 && (!onClear || selected.size === 0)) return null;
  return (
    <Group gap="xs">
      {ids.length > 0 && (
        <Button size="xs" variant="default" disabled={disabled} onClick={() => onAdd(ids)} className="pointer-coarse:h-10">
          {all ? tr("lists.selectAll", { count: found.length }) : tr("lists.selectSome", { count: ids.length })}
        </Button>
      )}
      {onClear && selected.size > 0 && (
        <Button size="xs" variant="subtle" disabled={disabled} onClick={onClear} className="pointer-coarse:h-10">
          {`${tr("lists.clear")}: ${selected.size}`}
        </Button>
      )}
    </Group>
  );
}
