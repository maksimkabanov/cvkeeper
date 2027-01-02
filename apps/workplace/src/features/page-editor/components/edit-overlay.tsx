import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ActionIcon, Button, Paper, Popover, Tooltip } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { ArrowLeft, Plus } from "lucide-react";
import { Drawer } from "../../windows/windows";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { useProfileT } from "../../profile-data/i18n";
import { parsePath, pathKey } from "../../profile-data/model/types";
import type { LaidOutPage } from "../../resumes/components/resume-preview";
import {
  canAdd,
  entryPathOf,
  indexesOf,
  isBlankEntry,
  placeOf,
} from "../../profile-data/model/entries";
import { depthOf, type Editing } from "../model/editing";
import { markAt, markNear, sameMark, type Box, type Mark } from "../model/marks";
import { entriesOf, samePlace, targetOf } from "../model/target";
import { toolbarHeight } from "../toolbar-height";
import { addLabelOf, EntryButtons } from "./entry-buttons";
import { EntryStops, type Stop } from "./entry-stops";
import { TargetForm } from "./target-form";
import { useBackSteps } from "./use-back-steps";
import type { PageActions } from "./use-entry-actions";
import { useFormName } from "./use-form-name";

/** Height of the buttons over an entry, which stand right above it. */
const BUTTONS_HEIGHT = 32;

/** How far a button under an entry overlaps it, so the pointer gets there without leaving the entry. */
const OVERLAP = 4;

/** An entry narrower than this, one of several in a line, has no room for "+" on its edge. */
const MIN_INSERT_WIDTH = 160;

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

/** Buttons right above what they belong to, at its right edge. */
function ButtonsAbove({
  box: { left, top, width },
  onClick,
  children,
}: {
  box: Box;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Paper
      withBorder
      shadow="sm"
      radius="md"
      className="absolute z-10 flex items-center px-0.5"
      style={{
        height: BUTTONS_HEIGHT,
        top: Math.max(0, top - BUTTONS_HEIGHT),
        // From its right edge, but never out of the page on the left
        left: `max(4px, ${left + width}px)`,
        transform: `translateX(max(-100%, ${-(left + width)}px))`,
      }}
      onClick={onClick}
    >
      {children}
    </Paper>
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
  onFirstShown,
}: {
  page: LaidOutPage;
  editing: Editing | undefined;
  actions: PageActions;
  onFirstShown: () => void;
}) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const narrow = useMediaQuery("(max-width: 48em)");
  const [hovered, setHovered] = useState<Mark>();
  /** The entry or the section under the pointer, which gets the buttons. */
  const [entry, setEntry] = useState<Mark>();
  /** The section under the pointer, which gets a button under its last entry. */
  const [section, setSection] = useState<Mark>();
  /** The entry under the pointer that gets "+" on its lower edge. */
  const [insertion, setInsertion] = useState<Mark>();
  const layer = useRef<HTMLDivElement>(null);
  /** A click says what made it only in some browsers. */
  const byFinger = useRef(false);

  const firstShown = useRef(onFirstShown);
  useEffect(() => {
    firstShown.current();
  }, []);

  const isCurrent = (mark: Mark) => samePlace(page.data, content, parsePath(mark.path));
  const canEdit = (mark: Mark) => isCurrent(mark) && targetOf(mark, content) !== undefined;
  const at = (
    event: PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
    accepts: (mark: Mark) => boolean,
    find = markAt,
  ) => {
    const origin = event.currentTarget.getBoundingClientRect();
    return find(page.marks, event.clientX - origin.left, event.clientY - origin.top, accepts);
  };
  const isWhole = (mark: Mark) =>
    mark.fields.length === 0 &&
    pathKey(entryPathOf(parsePath(mark.path))) === mark.path &&
    isCurrent(mark);
  const isSection = (mark: Mark) =>
    mark.fields.length === 0 &&
    mark.path !== "basics" &&
    parsePath(mark.path).length === 1 &&
    isCurrent(mark);
  /** Of an element split between pages, the part it ends with. */
  const endOf = (path: string) =>
    page.marks.filter((mark) => mark.path === path && mark.fields.length === 0).pop();
  const isLast = ({ list, index }: NonNullable<ReturnType<typeof placeOf>>) =>
    indexesOf(content, list).pop() === index;
  /**
   * The last one of a list is left out: under a section stands its button, and the last project
   * of a company ends where the company does, so "+" there would be taken for that of the company.
   */
  const canInsert = (mark: Mark) => {
    if (!isWhole(mark) || mark.width < MIN_INSERT_WIDTH || endOf(mark.path) !== mark) return false;
    const place = placeOf(content, parsePath(mark.path));
    return place !== undefined && !isLast(place) && canAdd(content, place.list);
  };
  const leave = () => {
    setHovered(undefined);
    setSection(undefined);
    setInsertion(undefined);
    setEntry(undefined);
  };

  const target = editing && targetOf(editing, content);
  // A cleared text is gone from the page: its form stays where it was
  const shownAt = editing && sameMark(page.marks, editing);
  const anchor = shownAt ?? editing;
  const nameOf = useFormName();
  // On phones the form covers the page as a screen of its own, so "back" of the browser leaves it, not the profile
  useBackSteps(
    depthOf(editing),
    actions.back,
    narrow === true,
  );

  // A new or moved entry may come up out of sight, and its form with it
  const [top, height] = [shownAt?.top, shownAt?.height];
  useEffect(() => {
    if (top === undefined || height === undefined || !layer.current) return;
    const from = layer.current.getBoundingClientRect().top + top;
    const bottom = window.innerHeight * (narrow ? 0.3 : 0.9);
    if (from + height < toolbarHeight() || from > bottom) {
      window.scrollBy({ top: from - toolbarHeight() - 2 * BUTTONS_HEIGHT, behavior: "smooth" });
    }
    // Only when the page is laid out anew or something else is edited: the user may scroll away
  }, [page.version, editing?.path, top, height, narrow]);

  const editedPlace = editing && placeOf(content, entryPathOf(parsePath(editing.path)));
  /** A blank one is for that already. */
  const isBlank =
    editedPlace !== undefined && isBlankEntry(content, editedPlace.list, editedPlace.index);
  const canAddAnother =
    narrow && editedPlace !== undefined && !isBlank && canAdd(content, editedPlace.list);
  const back = editing?.from && (
    <Button
      variant="subtle"
      color="gray"
      size={narrow ? "md" : "compact-sm"}
      leftSection={<ArrowLeft size={16} />}
      onClick={() => actions.back()}
      aria-label={tr("profileEditor.page.back", { name: nameOf(editing.from) })}
      className="max-w-full self-start"
      px={narrow ? "xs" : 4}
    >
      {nameOf(editing.from)}
    </Button>
  );

  const form = editing && target && (
    <TargetForm
      key={`${editing.path} ${editing.fields.join()}`}
      target={target}
      title={nameOf(editing, "title")}
      back={!narrow && back}
      all={editing.all === true}
      onShowAll={actions.showAll}
      buttons={
        <EntryButtons
          path={entryPathOf(parsePath(editing.path))}
          box={anchor ?? editing}
          actions={actions.inForm}
          adds={!narrow && !isBlank}
          size={narrow ? "lg" : "md"}
        />
      }
      addAnother={
        canAddAnother && (
          <Button
            variant="light"
            size="md"
            fullWidth
            leftSection={<Plus size={18} />}
            onClick={() => {
              const { left, top, width, height } = anchor ?? editing;
              actions.inForm.add(
                editedPlace.list,
                { left, top: top + height, width, height: 0 },
                editedPlace.index,
              );
            }}
          >
            {tr(addLabelOf(editedPlace.list))}
          </Button>
        )
      }
      large={narrow === true}
      onDone={actions.close}
    />
  );
  // The hovered one may be from before the last layout
  const outlined = hovered && sameMark(page.marks, hovered);
  const whole = entry && sameMark(page.marks, entry);
  const below = ({ left, top, width, height }: Box): Box => ({
    left,
    top: top + height,
    width,
    height: 0,
  });

  const sectionEnd = section && isCurrent(section) ? endOf(section.path) : undefined;
  const sectionList = sectionEnd && { path: [sectionEnd.path] };
  const edge = insertion && sameMark(page.marks, insertion);
  const inserted = edge && canInsert(edge) ? edge : undefined;
  const insertedPlace = inserted && placeOf(content, parsePath(inserted.path));
  const place = whole && placeOf(content, parsePath(whole.path));
  /** One of the buttons beside adds the same already. */
  const addsBeside =
    place !== undefined &&
    (inserted?.path === whole?.path ||
      (isLast(place) && place.list.workId === undefined && place.list.path[0] !== "basics"));

  const stops = entriesOf(page.marks, content).map(
    (mark): Stop => ({ key: mark.path, label: tr("profileEditor.page.edit", { name: nameOf(mark) }), mark }),
  );
  const openStop = editing && pathKey(entryPathOf(parsePath(editing.path)));

  // An empty resume has only its header, with nothing in it to click
  const [header] = page.marks;
  const empty = page.marks.every(({ path, fields }) => path === "basics" && fields.length === 0);

  return (
    <>
      {/* The buttons are inside, so the pointer on its way to them does not leave */}
      <div className="absolute inset-0" ref={layer} onPointerLeave={leave}>
          {!empty && (
            <EntryStops
              page={page}
              stops={stops}
              open={openStop}
              onOpen={({ mark }) => {
                if (canEdit(mark)) actions.edit(mark);
              }}
            />
          )}
          {/* For the mouse and fingers: the keyboard has EntryStops */}
          <div
            role="presentation"
            className={`absolute inset-0 ${outlined ? "cursor-pointer" : ""}`}
            onPointerDown={(event) => {
              byFinger.current = event.pointerType !== "mouse";
            }}
            onPointerMove={(event) => {
              if (event.pointerType !== "mouse") return;
              setHovered(at(event, canEdit));
              setEntry(at(event, isWhole));
              const inEntry = at(event, (mark) => isWhole(mark) && !isSection(mark)) !== undefined;
              const y = event.clientY - event.currentTarget.getBoundingClientRect().top;
              // On its way to a button the pointer crosses the gap below, where there is nothing else
              const kept = (mark: Mark | undefined) =>
                mark && !inEntry && Math.abs(y - mark.top - mark.height) < BUTTONS_HEIGHT
                  ? mark
                  : undefined;
              const [nextSection, nextInsertion] = [at(event, isSection), at(event, canInsert)];
              // The heading of the next section begins behind the button of this one
              setSection((last) => kept(last) ?? nextSection);
              setInsertion((last) => nextInsertion ?? kept(last));
            }}
            onClick={(event) => {
              const mark = at(event, canEdit, byFinger.current ? markNear : markAt);
              if (mark) actions.edit(mark);
              else actions.close();
            }}
          />
          {sectionEnd && sectionList && canAdd(content, sectionList) && (
            <Button
              variant="default"
              size="compact-sm"
              leftSection={<Plus size={14} />}
              className="!absolute z-10 shadow-sm"
              style={{ left: sectionEnd.left, top: sectionEnd.top + sectionEnd.height - OVERLAP }}
              onClick={() => {
                actions.add(sectionList, below(sectionEnd));
                leave();
              }}
            >
              {tr(addLabelOf(sectionList))}
            </Button>
          )}
          {inserted && insertedPlace && (
            <Tooltip label={tr(addLabelOf(insertedPlace.list))} openDelay={300} withArrow>
              <ActionIcon
                variant="default"
                size={24}
                radius="xl"
                aria-label={tr(addLabelOf(insertedPlace.list))}
                className="!absolute z-10 -translate-x-1/2 shadow-sm"
                style={{
                  left: inserted.left + inserted.width / 2,
                  top: inserted.top + inserted.height - OVERLAP,
                }}
                onClick={() => {
                  actions.add(insertedPlace.list, below(inserted), insertedPlace.index);
                  leave();
                }}
              >
                <Plus size={14} />
              </ActionIcon>
            </Tooltip>
          )}
          {whole && !isSection(whole) && (
            // The page is another one after most of them: nothing stays under the pointer
            <ButtonsAbove box={whole} onClick={leave}>
              <EntryButtons
                path={parsePath(whole.path)}
                box={whole}
                actions={actions}
                disabled={!isCurrent(whole)}
                adds={!addsBeside}
              />
            </ButtonsAbove>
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
          opened={Boolean(form)}
          onClose={actions.close}
          position="bottom"
          title={back}
          // As tall as the fields, so the page stays in sight above them
          styles={{ content: { height: "auto", maxHeight: "70dvh" } }}
          closeButtonProps={{ "aria-label": tr("profileEditor.page.done") }}
        >
          {form}
        </Drawer>
      ) : (
        anchor && form && (
          <Popover
            // Another element gets a popover of its own, placed anew
            key={`${editing.path} ${editing.fields.join()}`}
            opened
            onChange={(opened) => !opened && actions.close()}
            // Menus of the fields open outside of the popover: a click there is not one away from it
            closeOnClickOutside={false}
            position="bottom-start"
            // A tall form covers what it edits rather than leave the window or lie over the toolbar
            middlewares={{
              flip: true,
              shift: { crossAxis: true, padding: { top: toolbarHeight(), bottom: 8, left: 8, right: 8 } },
            }}
            width={460}
            shadow="lg"
            radius="md"
            withArrow
            // It lies at the end of the document: Tab would leave the window from its last field
            trapFocus
          >
            <Popover.Target>
              <div className="pointer-events-none absolute" style={boxStyle(anchor)} />
            </Popover.Target>
            <Popover.Dropdown
              aria-labelledby={undefined}
              aria-label={nameOf(editing, "title")}
              className="max-h-[60vh] overflow-y-auto overscroll-contain"
              onKeyDown={(event) => event.key === "Escape" && actions.close()}
            >
              {form}
            </Popover.Dropdown>
          </Popover>
        )
      )}
    </>
  );
}
