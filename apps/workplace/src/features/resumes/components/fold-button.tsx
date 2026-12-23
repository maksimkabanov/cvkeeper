import type { ReactNode } from "react";
import { Button } from "@mantine/core";
import { ChevronDown } from "lucide-react";

/** Shows and hides what stands below it. */
export function FoldButton({
  expanded,
  onToggle,
  children,
}: {
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      variant="subtle"
      color="gray"
      size="xs"
      px={6}
      aria-expanded={expanded}
      onClick={onToggle}
      rightSection={
        <ChevronDown size={14} style={{ transform: expanded ? "rotate(180deg)" : undefined }} />
      }
    >
      {children}
    </Button>
  );
}
