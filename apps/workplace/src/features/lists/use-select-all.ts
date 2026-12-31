import { useEffect, useRef, useState } from "react";
import { boxOver, type Selected } from "./selection";

/** Whom a box over a list, or over a group of it, is about. */
type Over = {
  /** Names it among the boxes of the same `scope`. */
  key?: string;
  /** Those of it whose pages are loaded, and whether that is all of them. */
  shown: string[];
  whole: boolean;
};

const NOTHING: ReadonlyMap<string, readonly string[]> = new Map();

/**
 * Selects all that a list has, also what is on pages that are not loaded: the api tells which these are, and the box
 * goes on to know them. `scope` names what the list was asked for: an answer for another one selects nothing.
 */
export function useSelectAll(scope: string) {
  /** What the api has found, by the scope and the key. */
  const [found, setFound] = useState(NOTHING);
  const [filling, setFilling] = useState(false);
  /** Counts the selections: what comes for one that is over selects nothing in the next. */
  const current = useRef(0);
  const latest = useRef(scope);
  useEffect(() => {
    latest.current = scope;
  });

  const nameOf = (asked: string, key = "") => JSON.stringify([asked, key]);
  /** All of them as far as they are known. */
  const known = ({ key, shown, whole }: Over) => {
    const others = found.get(nameOf(scope, key));
    if (whole || !others) return { ids: shown, complete: whole };
    return { ids: [...new Set([...others, ...shown])], complete: true };
  };

  return {
    /** An answer is on its way. */
    filling,
    known,
    boxOver: (selected: Selected, over: Over) => {
      const { ids, complete } = known(over);
      return boxOver(selected, ids, complete);
    },
    /** The selection is over, or starts anew. */
    reset: () => {
      current.current++;
      setFilling(false);
      setFound(NOTHING);
    },
    /** Tells later whether this selection still goes on, and not another one. */
    watch: () => {
      const number = current.current;
      return () => number === current.current;
    },
    /** Asks the api for all of them. Undefined when the answer is not wanted any more; rejects when there is none. */
    find: async <T extends { id: string }>(ask: () => Promise<{ items: T[] }>, key?: string): Promise<T[] | undefined> => {
      const number = current.current;
      const asked = latest.current;
      setFilling(true);
      try {
        const { items } = await ask();
        if (number !== current.current || asked !== latest.current) return undefined;
        setFound((before) => new Map(before).set(nameOf(asked, key), items.map(({ id }) => id)));
        return items;
      } catch (error) {
        if (number === current.current) throw error;
        return undefined;
      } finally {
        if (number === current.current) setFilling(false);
      }
    },
  };
}
