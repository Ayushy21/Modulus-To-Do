import { useEffect, useState } from 'react';

/**
 * Delays propagating a fast-changing value.
 *
 * Used by the search box: without it, every keystroke would fire a request to
 * `/tasks?search=…`. The timer resets on each change, so only a pause in typing
 * triggers the query.
 */
export function useDebouncedValue<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
