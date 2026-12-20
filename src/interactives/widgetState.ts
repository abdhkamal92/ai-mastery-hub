import { createContext, useContext, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

/** The interactive id whose controls should persist ("resume exactly"). Null outside a scope: plain useState. */
export const WidgetScope = createContext<string | null>(null);

export const WIDGET_PREFIX = 'aimh:w:';
const keyFor = (scope: string, name: string) => `${WIDGET_PREFIX}${scope}:${name}`;

function read<T>(key: string | null, init: T | (() => T)): T {
  if (key) {
    try {
      const s = localStorage.getItem(key);
      if (s != null) return JSON.parse(s) as T;
    } catch {
      /* ignore bad JSON or blocked storage */
    }
  }
  return typeof init === 'function' ? (init as () => T)() : init;
}

/**
 * useState that remembers its value per interactive, so a simulation reopens exactly where you left it.
 * Only for JSON-serialisable control values (sliders, selects, text, placements), never for play/busy flags.
 */
export function useWidgetState<T>(name: string, init: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const scope = useContext(WidgetScope);
  const key = scope ? keyFor(scope, name) : null;
  const [v, setV] = useState<T>(() => read(key, init));
  const first = useRef(v);
  const dirty = useRef(false);
  useEffect(() => {
    // Write only once the user has changed something, so merely viewing a widget saves nothing.
    if (!Object.is(v, first.current)) dirty.current = true;
    if (!key || !dirty.current) return;
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {
        /* storage full or blocked: keep working in memory */
      }
    }, 250);
    return () => {
      window.clearTimeout(id);
    };
  }, [key, v]);
  return [v, setV];
}

/** True when this interactive has any saved control state. */
export function hasWidgetState(scope: string): boolean {
  const p = `${WIDGET_PREFIX}${scope}:`;
  for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i)?.startsWith(p)) return true;
  return false;
}

/** Forget every saved control of one interactive. */
export function clearWidgetState(scope: string) {
  const p = `${WIDGET_PREFIX}${scope}:`;
  const drop: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith(p)) drop.push(k);
  }
  drop.forEach((k) => localStorage.removeItem(k));
}
