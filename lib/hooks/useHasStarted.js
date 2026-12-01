"use client";

import { useEffect, useReducer } from "react";
import { hasStarted, parseStart } from "@/lib/eventTiming";

// setTimeout overflows past this many ms (~24.8 days); longer waits are chained.
const MAX_DELAY = 2 ** 31 - 1;

/** Whether the event has started, re-rendering the caller the moment it does. */
export default function useHasStarted(startDate) {
  const [timerFires, onTimer] = useReducer(n => n + 1, 0);
  const start = parseStart(startDate);
  const started = hasStarted(start);

  useEffect(() => {
    if (started || start === null) return undefined;
    // +1 because the guard is strictly after the start instant.
    const id = setTimeout(onTimer, Math.min(start - Date.now() + 1, MAX_DELAY));
    return () => clearTimeout(id);
  }, [started, start, timerFires]);

  return started;
}
