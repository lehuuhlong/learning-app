"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * The server's time in whole seconds, ticking every second; null until calibrated. Section
 * start times come from the server, so the countdown corrects for a wrong device clock using
 * `serverNow`, the server time when the page was rendered.
 */
export function useServerClock(serverNow: number): number | null {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const skew = serverNow - Date.now();
      store.current = Math.floor((Date.now() + skew) / 1000);
      onChange();
      const id = setInterval(() => {
        store.current = Math.floor((Date.now() + skew) / 1000);
        onChange();
      }, 1000);
      return () => {
        clearInterval(id);
        store.current = null;
      };
    },
    [serverNow],
  );
  return useSyncExternalStore(subscribe, () => store.current, () => null);
}

const store: { current: number | null } = { current: null };
