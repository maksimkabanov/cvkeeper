import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Button, Drawer, Paper, Popover } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { useProfileT } from "../../profile-data/i18n";
import { parsePath, pathKey } from "../../profile-data/model/types";
import type { LaidOutPage } from "../../resumes/components/resume-preview";
import { entryPathOf } from "../../profile-data/model/entries";
import { markAt, sameMark, type Box, type Mark } from "../model/marks";
import { samePlace, targetOf } from "../model/target";
import { EntryButtons } from "./entry-buttons";
import { TargetForm } from "./target-form";
import type { Editing, EntryActions } from "./use-entry-actions";

/** Height of the buttons over an entry, which stand right above it. */
const BUTTONS_HEIGHT = 32;

/** The toolbar of the editor sticks to the top and covers this much of the page. */
export const TOOLBAR_HEIGHT = 96;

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
  actions,
}: {
  page: LaidOutPage;
  editing: Editing | undefined;
  actions: EntryActions;
}) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const narrow = useMediaQuery("(max-width: 48em)");
  const [hovered, setHovered] = useState<Mark>();
  /** The entry or the section under the pointer, which gets the buttons. */
  const [entry, setEntry] = useState<Mark>();
  const layer = useRef<HTMLDivElement>(null);

  const isCurrent = (mark: Mark) => samePlace(page.data, content, parsePath(mark.path));
  const canEdit = (mark: Mark) => isCurrent(mark) && targetOf(mark, content) !== undefined;
  const at = (
    event: PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
    accepts: (mark: Mark) => boolean,
  ) => {
    const origin = event.currentTarget.getBoundingClientRect();
    return markAt(page.marks, event.clientX - origin.left, event.clientY - origin.top, accepts);
  };
  const isWhole = (mark: Mark) =>
    mark.fields.length === 0 &&
    pathKey(entryPathOf(parsePath(mark.path))) === mark.path &&
    isCurrent(mark);
  const leave = () => {
    setHovered(undefined);
    setEntry(undefined);
  };

  const target = editing && targetOf(editing, content);
  // A cleared text is gone from the page: its form stays where it was
  const shownAt = editing && sameMark(page.marks, editing);
  const anchor = shownAt ?? editing;
  const close = () => {
    // Fields finish what was typed when they lose the focus: a tag, a date
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    actions.edit(undefined);
  };

  // A new or moved entry may come up out of sight, and its form with it
  const [top, height] = [shownAt?.top, shownAt?.height];
  useEffect(() => {
    if (top === undefined || height === undefined || !layer.current) return;
    const from = layer.current.getBoundingClientRect().top + top;
    const bottom = window.innerHeight * (narrow ? 0.3 : 0.9);
    if (from + height < TOOLBAR_HEIGHT || from > bottom) {
      window.scrollBy({ top: from - TOOLBAR_HEIGHT - 2 * BUTTONS_HEIGHT, behavior: "smooth" });
    }
    // Only when the page is laid out anew or something else is edited: the user may scroll away
  }, [page.version, editing?.path, top, height, narrow]);

  const form = editing && target && (
    <TargetForm
      key={`${editing.path} ${editing.fields.join()}`}
      target={target}
      buttons={
        <EntryButtons
          path={entryPathOf(parsePath(editing.path))}
          box={anchor ?? editing}
          actions={actions}
          size={narrow ? "lg" : "md"}
        />
      }
      onDone={close}
    />
  );
  // The hovered one may be from before the last layout
  const outlined = hovered && sameMark(page.marks, hovered);
  const whole = entry && sameMark(page.marks, entry);
  // An empty resume has only its header, with nothing in it to click
  const [header] = page.marks;
  const empty = page.marks.every(({ path, fields }) => path === "basics" && fields.length === 0);

  return (
    <>
      {/* The buttons are inside, so the pointer on its way to them does not leave */}
      <div className="absolute inset-0" ref={layer} onPointerLeave={leave}>
        <div
          className={`absolute inset-0 ${outlined ? "cursor-pointer" : ""}`}
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse") return;
            setHovered(at(event, canEdit));
            setEntry(at(event, isWhole));
          }}
          onClick={(event) => {
            const mark = at(event, canEdit);
            if (mark) actions.edit(mark);
            else close();
          }}
        />
        {whole && (
          <Paper
            withBorder
            shadow="sm"
            radius="md"
            className="absolute z-10 flex items-center px-0.5"
            style={{
              height: BUTTONS_HEIGHT,
              top: Math.max(0, whole.top - BUTTONS_HEIGHT),
              // From its right edge, but never out of the page on the left
              left: `max(4px, ${whole.left + whole.width}px)`,
              transform: `translateX(max(-100%, ${-(whole.left + whole.width)}px))`,
            }}
            // The page is another one after most of them: nothing stays under the pointer
            onClick={leave}
          >
            <EntryButtons
              path={parsePath(whole.path)}
              box={whole}
              actions={actions}
              disabled={!isCurrent(whole)}
            />
          </Paper>
        )}
      </div>
      {empty && header && !editing && (
        <div className="pointer-events-none absolute inset-x-0 top-60 flex justify-center">
          <Button className="pointer-events-auto" onClick={() => actions.edit(header)}>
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
            // A tall form covers what it edits rather than leave the window or lie over the toolbar
            middlewares={{
              flip: true,
              shift: { crossAxis: true, padding: { top: TOOLBAR_HEIGHT, bottom: 8, left: 8, right: 8 } },
            }}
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
