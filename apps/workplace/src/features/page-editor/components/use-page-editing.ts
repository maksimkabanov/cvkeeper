import { useState } from "react";
import { finishTyping } from "../../profile-data/components/finish-typing";
import { useRestoreThrough, useResumeDocument } from "../../profile-data/components/resume-form";
import { useRemoveEntry } from "../../profile-data/components/use-remove-entry";
import { openEntry, withoutBlankEntries } from "../../profile-data/model/entries";
import { pathKey, type Path } from "../../profile-data/model/types";
import { blockOf, followBlock, type Block } from "../model/target";

/** Where the form stands beside the page; on narrower screens it covers the lower part of it. */
export const BESIDE = "(min-width: 64rem)";

export type PageEditing = {
  /** What has its form open. */
  editing: Block | undefined;
  /** Opens the form of a block in place of the one that is open. */
  edit: (block: Block) => void;
  /** Adds an entry to a list and opens it, or the last one while it is blank. */
  add: (list: Path) => void;
  /** Removes an entry and closes its form. */
  remove: (entry: Path) => void;
  close: () => void;
};

/** What is edited on the page. An entry left blank goes away with its form. */
export function usePageEditing(): PageEditing {
  const { update, latest } = useResumeDocument();
  const removeEntry = useRemoveEntry();
  const [editing, setEditing] = useState<Block>();

  /** The document before and after the open form is left. */
  const leave = () => {
    finishTyping();
    const before = latest();
    return { before, after: withoutBlankEntries(before) };
  };

  // An entry brought back moves the others: the form stays with its own
  useRestoreThrough((change) => {
    const before = latest();
    const after = change(before);
    update(() => after);
    setEditing((open) => open && followBlock(before, after, { path: open.path }));
  });

  return {
    editing,
    edit: (block) => {
      const { before, after } = leave();
      if (after !== before) update(() => after);
      setEditing(followBlock(before, after, block));
    },
    add: (list) => {
      const { content, index } = openEntry(leave().after, { path: list });
      update(() => content);
      if (index === undefined) return setEditing(undefined);
      const entry = [...list, index];
      setEditing({ ...blockOf({ path: pathKey(entry), fields: [] }, content)!, focus: entry });
    },
    remove: (entry) => {
      finishTyping();
      removeEntry({ path: entry.slice(0, -1) }, Number(entry[entry.length - 1]), () => setEditing(undefined));
    },
    close: () => {
      const { before, after } = leave();
      if (after !== before) update(() => after);
      setEditing(undefined);
    },
  };
}
