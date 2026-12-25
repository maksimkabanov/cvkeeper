import type { MouseEvent, ReactNode } from "react";
import { FileButton } from "@mantine/core";

type PickFilesProps = {
  /** Types and extensions, as `accept` of an input. */
  accept: string;
  onPick: (files: File[]) => void;
  children: (props: { onClick: () => void }) => ReactNode;
};

type PickFileProps = Omit<PickFilesProps, "onPick"> & { onPick: (file: File) => void };

const forgetLast = {
  onClick: (event: MouseEvent<HTMLInputElement>) => {
    event.currentTarget.value = "";
  },
};

/**
 * A button that asks for a file. A browser says nothing when the file chosen before is chosen again, e.g. one that was
 * corrected after an import refused it, so the choice is forgotten each time. Use it instead of Mantine's `FileButton`.
 */
export function PickFile({ accept, onPick, children }: PickFileProps) {
  return (
    <FileButton accept={accept} onChange={(file) => file && onPick(file)} inputProps={forgetLast}>
      {children}
    </FileButton>
  );
}

/** The same for many files at once. */
export function PickFiles({ accept, onPick, children }: PickFilesProps) {
  return (
    <FileButton multiple accept={accept} onChange={(files) => files.length > 0 && onPick(files)} inputProps={forgetLast}>
      {children}
    </FileButton>
  );
}
