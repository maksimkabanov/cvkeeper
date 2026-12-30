import { useEffect, useRef, type ComponentProps, type MouseEvent, type ReactNode, type RefObject } from "react";
import { DndContext, MouseSensor, useDraggable, useSensor, useSensors, type Active } from "@dnd-kit/core";
import type { Box } from "../model/marks";
import type { Drop } from "../model/drop";

/** Only the mouse drags here, so there is nothing to say to a screen reader; dnd-kit would say it in English. */
const SILENT = {
  announcements: {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
  },
  screenReaderInstructions: { draggable: "" },
};

/** What is dragged: the item of a handle, or the one the pointer took from a `DragSurface`. */
const keyOf = ({ id, data }: Active): string =>
  (data.current as { taken?: RefObject<string | undefined> } | undefined)?.taken?.current ?? String(id);

/**
 * Drags what a `DragHandle` or a `DragSurface` in it names over the page. The page is in a frame and stands still, or its pages would break
 * anew at every move: only a line shows where the item goes.
 */
export function PageDrag({
  layer,
  findDrop,
  onStart,
  onMove,
  onEnd,
  children,
}: {
  /** What lies over the page: places on the page are counted from its corner. */
  layer: RefObject<HTMLElement | null>;
  findDrop: (key: string, x: number, y: number) => Drop | undefined;
  onStart: (key: string) => void;
  onMove: (drop: Drop | undefined) => void;
  /** `drop` is undefined when nothing moves. */
  onEnd: (key: string, drop: Drop | undefined) => void;
  children: ReactNode;
}) {
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }));
  /** Where the pointer is in the window: the `delta` of dnd-kit is wrong once the page has scrolled by itself. */
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const follow = ({ clientX, clientY }: PointerEvent) => {
      pointer.current = { x: clientX, y: clientY };
    };
    window.addEventListener("pointermove", follow, true);
    return () => window.removeEventListener("pointermove", follow, true);
  }, []);

  const dropOf = ({ active }: { active: Active }) => {
    const corner = layer.current?.getBoundingClientRect();
    if (!corner) return undefined;
    return findDrop(keyOf(active), pointer.current.x - corner.left, pointer.current.y - corner.top);
  };

  return (
    <DndContext
      sensors={sensors}
      accessibility={SILENT}
      // At its own speed a resume is over before one can aim
      autoScroll={{ acceleration: 4 }}
      onDragStart={({ active }) => onStart(keyOf(active))}
      onDragMove={(event) => onMove(dropOf(event))}
      onDragEnd={(event) => onEnd(keyOf(event.active), dropOf(event))}
      onDragCancel={({ active }) => onEnd(keyOf(active), undefined)}
    >
      {children}
    </DndContext>
  );
}

/** Lies over the page and drags what `keyAt` finds under the pointer; a press that does not move is a click as before. */
export function DragSurface({
  keyAt,
  ...props
}: { keyAt: (event: MouseEvent<HTMLDivElement>) => string | undefined } & ComponentProps<"div">) {
  const taken = useRef<string>(undefined);
  const { setNodeRef, listeners } = useDraggable({ id: "page", data: { taken } });
  return (
    <div
      {...props}
      role="presentation"
      ref={setNodeRef}
      onMouseDown={(event) => {
        taken.current = keyAt(event);
        if (taken.current !== undefined) listeners?.onMouseDown?.(event);
      }}
    />
  );
}

/** Shows where a dragged item goes. */
export function DropLine({ line: { left, top, width, height } }: { line: Box }) {
  const upright = width === 0;
  return (
    <div
      className="pointer-events-none absolute z-20 rounded-full bg-primary"
      style={
        upright ? { left: left - 1.5, top: top - 2, width: 3, height: height + 4 } : { left, top: top - 1.5, width, height: 3 }
      }
    />
  );
}
