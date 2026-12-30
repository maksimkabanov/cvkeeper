import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { DndContext, MouseSensor, useSensor, useSensors, type Active } from "@dnd-kit/core";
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

/**
 * Drags what a `DragHandle` in it names over the page. The page is in a frame and stands still, or its pages would break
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
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 4 } }));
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
    return findDrop(String(active.id), pointer.current.x - corner.left, pointer.current.y - corner.top);
  };

  return (
    <DndContext
      sensors={sensors}
      accessibility={SILENT}
      // At its own speed a resume is over before one can aim
      autoScroll={{ acceleration: 4 }}
      onDragStart={({ active }) => onStart(String(active.id))}
      onDragMove={(event) => onMove(dropOf(event))}
      onDragEnd={(event) => onEnd(String(event.active.id), dropOf(event))}
      onDragCancel={({ active }) => onEnd(String(active.id), undefined)}
    >
      {children}
    </DndContext>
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
