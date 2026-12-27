import { ActionIcon, type ActionIconProps } from "@mantine/core";
import { ListChecks } from "lucide-react";
import { useProfileT } from "../profile-data/i18n";

/** Shows the boxes with which items of a list are selected, or hides them. It stands beside the search or the order of the list. */
export function SelectButton({
  selecting,
  size = "input-md",
  onClick,
}: {
  selecting: boolean;
  /** That of what stands beside it: a text field by default. */
  size?: ActionIconProps["size"];
  onClick: () => void;
}) {
  const { tr } = useProfileT();
  return (
    <ActionIcon
      variant={selecting ? "light" : "default"}
      size={size}
      aria-pressed={selecting}
      aria-label={tr("lists.select")}
      title={tr("lists.select")}
      onClick={onClick}
      className="shrink-0"
    >
      <ListChecks size={18} />
    </ActionIcon>
  );
}
