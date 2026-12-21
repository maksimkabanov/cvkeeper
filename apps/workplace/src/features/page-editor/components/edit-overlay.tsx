import { useState, type PointerEvent } from "react";
import { Button, Drawer, Popover } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { useProfileT } from "../../profile-data/i18n";
import { parsePath } from "../../profile-data/model/types";
import type { LaidOutPage } from "../../resumes/components/resume-preview";
import { markAt, sameMark, type Box, type Mark } from "../model/marks";
import { samePlace, targetOf } from "../model/target";
import { TargetForm } from "./target-form";

const boxStyle = ({ left, top, width, height }: Box) => ({ left, top, width, height });

/** Frame of a mark on the page, a little wider than its text. */
function Outline({ mark, strong }: { mark: Mark; strong?: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute rounded-sm outline-2 outline-offset-2 ${
        strong ? "outline-primary" : "bg-primary/5 outline-primary/40"
      }`}
      style={boxStyle(mark)}
    />
  );
}

/**
 * Lies over the page and edits what is clicked. The page itself takes no
 * part: it only said once, when laid out, where its elements are.
 */
export function EditOverlay({
  page,
  editing,
  onEdit,
}: {
  page: LaidOutPage;
  /** The mark being edited, as it was when clicked. */
  editing: Mark | undefined;
  onEdit: (mark: Mark | undefined) => void;
}) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const narrow = useMediaQuery("(max-width: 48em)");
  const [hovered, setHovered] = useState<Mark>();

  const canEdit = (mark: Mark) =>
    samePlace(page.data, content, parsePath(mark.path)) && targetOf(mark, content) !== undefined;
  const at = (event: PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>) => {
    const origin = event.currentTarget.getBoundingClientRect();
    return markAt(page.marks, event.clientX - origin.left, event.clientY - origin.top, canEdit);
  };

  const target = editing && targetOf(editing, content);
  // A cleared text is gone from the page: its form stays where it was
  const anchor = editing && (sameMark(page.marks, editing) ?? editing);
  const close = () => {
    // Fields finish what was typed when they lose the focus: a tag, a date
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    onEdit(undefined);
  };
  const form = editing && target && (
    <TargetForm key={`${editing.path} ${editing.fields.join()}`} target={target} onDone={close} />
  );
  // The hovered one may be from before the last layout
  const outlined = hovered && sameMark(page.marks, hovered);
  // An empty resume has only its header, with nothing in it to click
  const [header] = page.marks;
  const empty = page.marks.every(({ path, fields }) => path === "basics" && fields.length === 0);

  return (
    <>
      <div
        className={`absolute inset-0 ${outlined ? "cursor-pointer" : ""}`}
        onPointerMove={(event) => event.pointerType === "mouse" && setHovered(at(event))}
        onPointerLeave={() => setHovered(undefined)}
        onClick={(event) => {
          const mark = at(event);
          if (mark) onEdit(mark);
          else close();
        }}
      />
      {empty && header && !editing && (
        <div className="pointer-events-none absolute inset-x-0 top-60 flex justify-center">
          <Button className="pointer-events-auto" onClick={() => onEdit(header)}>
            {tr("profileEditor.page.start")}
          </Button>
        </div>
      )}
      {outlined && <Outline mark={outlined} />}
      {anchor && target && <Outline mark={anchor} strong />}
      {narrow ? (
        <Drawer
          opened={form !== undefined}
          onClose={close}
          position="bottom"
          // As tall as the fields, so the page stays in sight above them
          styles={{ content: { height: "auto", maxHeight: "70dvh" } }}
          closeButtonProps={{ "aria-label": tr("profileEditor.page.done") }}
        >
          {form}
        </Drawer>
      ) : (
        anchor && (
          <Popover
            // Another element gets a popover of its own, placed anew
            key={`${editing.path} ${editing.fields.join()}`}
            opened={target !== undefined}
            onChange={(opened) => !opened && close()}
            // Menus of the fields open outside of the popover: a click there is not one away from it
            closeOnClickOutside={false}
            position="bottom-start"
            width={460}
            shadow="lg"
            radius="md"
            withArrow
            trapFocus={false}
          >
            <Popover.Target>
              <div className="pointer-events-none absolute" style={boxStyle(anchor)} />
            </Popover.Target>
            <Popover.Dropdown
              className="max-h-[60vh] overflow-y-auto overscroll-contain"
              onKeyDown={(event) => event.key === "Escape" && close()}
            >
              {form}
            </Popover.Dropdown>
          </Popover>
        )
      )}
    </>
  );
}
