import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Pencil, Plus } from "lucide-react";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { useProfileT } from "../../profile-data/i18n";
import { canAdd } from "../../profile-data/model/entries";
import { parsePath } from "../../profile-data/model/types";
import type { LaidOutPage } from "../../resumes/components/resume-preview";
import { markAt, type Box, type Mark } from "../model/marks";
import { blockAt, blockOf, blocksOf, samePlace } from "../model/target";
import { toolbarHeight } from "../toolbar-height";
import { EntryStops } from "./entry-stops";
import { useBlockName } from "./use-block-name";
import { BESIDE, type PageEditing } from "./use-page-editing";

/** Frame of a block, a little wider than its text. */
function Outline({ box: { left, top, width, height }, label }: { box: Box; label?: string }) {
  return (
    <div
      className={`pointer-events-none absolute rounded-sm outline-2 outline-offset-4 ${
        label ? "bg-primary/5 outline-primary/40" : "outline-primary"
      }`}
      style={{ left, top, width, height }}
    >
      {label && (
        <span className="absolute -top-1 right-0 flex max-w-full -translate-y-full items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
          <Pencil size={12} className="shrink-0" />
          <span className="truncate">{label}</span>
        </span>
      )}
    </div>
  );
}

/**
 * Lies over the page and opens the form of the block that is clicked. The page itself takes no
 * part: it only said once, when laid out, where its elements are.
 */
export function EditOverlay({
  page,
  editing,
  edit,
  add,
  close,
  onFirstShown,
}: { page: LaidOutPage; onFirstShown: () => void } & PageEditing) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const nameOf = useBlockName();
  const beside = useMediaQuery(BESIDE, true, { getInitialValueInEffect: false });
  /** The path of the block under the pointer. */
  const [hovered, setHovered] = useState<string>();
  /** The section under the pointer, which gets a button under its last entry. */
  const [section, setSection] = useState<string>();
  const layer = useRef<HTMLDivElement>(null);

  const firstShown = useRef(onFirstShown);
  useEffect(() => {
    firstShown.current();
  }, []);

  const isCurrent = (mark: Mark) => samePlace(page.data, content, parsePath(mark.path));
  const isSection = (mark: Mark) =>
    mark.path !== "basics" && blockOf(mark, content)?.path === mark.path && parsePath(mark.path).length === 1;
  const blocks = blocksOf(page.marks, content);
  const pointOf = (event: MouseEvent<HTMLElement>) => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    return [event.clientX - left, event.clientY - top] as const;
  };
  const leave = () => {
    setHovered(undefined);
    setSection(undefined);
  };

  // A new entry may come up out of sight
  const shown = editing && blocks.get(editing.path)?.[0];
  const [top, height] = [shown?.top, shown?.height];
  useEffect(() => {
    if (top === undefined || height === undefined || !layer.current) return;
    const from = layer.current.getBoundingClientRect().top + top;
    if (from + height < toolbarHeight() || from > window.innerHeight * (beside ? 0.9 : 0.2)) {
      window.scrollBy({ top: from - toolbarHeight(), behavior: "smooth" });
    }
    // Only when the page is laid out anew or something else is edited: the user may scroll away
  }, [page.version, editing?.path, top, height, beside]);

  // Of a section split between pages, the part it ends with
  const sectionEnd = page.marks.filter((mark) => mark.path === section && mark.fields.length === 0).pop();
  // An empty resume has only its header, with nothing in it to click
  const empty = page.marks.every(({ path, fields }) => path === "basics" && fields.length === 0);

  return (
    <>
      {/* The button is inside, so the pointer on its way to it does not leave */}
      <div className="absolute inset-0" ref={layer} onPointerLeave={leave}>
        {!empty && (
          <EntryStops
            page={page}
            stops={[...blocks].map(([path, [mark]]) => ({
              key: path,
              label: tr("profileEditor.page.edit", { name: nameOf(path) }),
              mark,
            }))}
            open={editing?.path}
            onOpen={({ key, mark }) => {
              if (isCurrent(mark)) edit({ path: key });
            }}
          />
        )}
        {/* For the mouse and fingers: the keyboard has EntryStops */}
        <div
          role="presentation"
          className={`absolute inset-0 ${hovered ? "cursor-pointer" : ""}`}
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse") return;
            const [x, y] = pointOf(event);
            setHovered(blockAt(page.marks, content, x, y, isCurrent)?.path);
            const next = markAt(page.marks, x, y, isSection)?.path;
            // On its way to the button the pointer crosses the gap under the section
            const nearButton = sectionEnd && Math.abs(y - sectionEnd.top - sectionEnd.height) < 32;
            if (!nearButton) setSection(next);
          }}
          onClick={(event) => {
            const block = blockAt(page.marks, content, ...pointOf(event), isCurrent);
            if (block) edit(block);
            else close();
          }}
        />
        {section && sectionEnd && canAdd(content, { path: [section] }) && (
          <Button
            variant="default"
            size="compact-sm"
            leftSection={<Plus size={14} />}
            className="!absolute z-10 shadow-sm"
            style={{ left: sectionEnd.left, top: sectionEnd.top + sectionEnd.height + 4 }}
            onClick={() => {
              add([section]);
              leave();
            }}
          >
            {tr(`profileEditor.sections.${section}.add`)}
          </Button>
        )}
      </div>
      {empty && !editing && (
        <div className="pointer-events-none absolute inset-x-0 top-60 flex justify-center">
          <Button className="pointer-events-auto" onClick={() => edit({ path: "basics" })}>
            {tr("profileEditor.page.start")}
          </Button>
        </div>
      )}
      {hovered &&
        hovered !== editing?.path &&
        blocks
          .get(hovered)
          ?.map((box, index) => (
            <Outline key={index} box={box} label={tr("profileEditor.page.edit", { name: nameOf(hovered) })} />
          ))}
      {editing && blocks.get(editing.path)?.map((box, index) => <Outline key={index} box={box} />)}
    </>
  );
}
