import { useEffect, useRef, useState } from 'react';
import type { SearchEngine } from './suggestions';
import { fetchEngineSuggestions } from './suggestions';

export function useEngineSuggestions(
  query: string,
  engine: SearchEngine,
  enabled: boolean,
) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const latestRequest = useRef(0);

  useEffect(() => {
    const requestId = ++latestRequest.current;
    const controller = new AbortController();
    const cleaned = query.trim();
    let active = true;
    let debounce: number | undefined;
    let timeout: number | undefined;
    setSuggestions([]);
    setLoading(false);

    if (!enabled || cleaned.length < 2 || /^https?:\/\//i.test(cleaned)) {
      return () => {
        active = false;
        controller.abort();
      };
    }

    debounce = window.setTimeout(() => {
      if (!active) return;
      setLoading(true);
      timeout = window.setTimeout(() => controller.abort(), 4500);
      void fetchEngineSuggestions(engine, cleaned, controller.signal)
        .then((items) => {
          if (active && requestId === latestRequest.current) setSuggestions(items);
        })
        .catch(() => {
          // Suggestions are progressive enhancement: offline/provider failures
          // stay silent and the local results remain available.
        })
        .finally(() => {
          if (timeout !== undefined) window.clearTimeout(timeout);
          if (active && requestId === latestRequest.current) setLoading(false);
        });
    }, 220);

    return () => {
      active = false;
      if (debounce !== undefined) window.clearTimeout(debounce);
      if (timeout !== undefined) window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, engine, enabled]);

  return { suggestions, loading };
}
