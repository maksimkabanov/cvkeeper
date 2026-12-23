import type { ReactNode } from "react";
import { FileButton } from "@mantine/core";

type PickFileProps = {
  /** Types and extensions, as `accept` of an input. */
  accept: string;
  onPick: (file: File) => void;
  children: (props: { onClick: () => void }) => ReactNode;
};

/**
 * A button that asks for a file. A browser says nothing when the file chosen before is chosen again, e.g. one that was
 * corrected after an import refused it, so the choice is forgotten each time. Use it instead of Mantine's `FileButton`.
 */
export function PickFile({ accept, onPick, children }: PickFileProps) {
  return (
    <FileButton
      accept={accept}
      onChange={(file) => file && onPick(file)}
      inputProps={{
        onClick: (event) => {
          event.currentTarget.value = "";
        },
      }}
    >
      {children}
    </FileButton>
  );
}
