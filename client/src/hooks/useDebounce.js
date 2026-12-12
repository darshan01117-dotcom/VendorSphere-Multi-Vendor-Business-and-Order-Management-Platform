import { useEffect, useState } from "react";

/**
 * Delays updating a reactive value until `delayMs` has elapsed since the last change.
 * Cleans up pending timers on change or unmount to avoid obsolete state updates.
 */
export function useDebounce(value, delayMs = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => clearTimeout(timerId);
  }, [value, delayMs]);

  return debouncedValue;
}
