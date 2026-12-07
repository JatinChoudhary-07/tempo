import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getState, onFrame, subscribe } from './store';
import type { AppState } from './types';

export function useApp(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/** Runs a callback on every animation frame without re-rendering React. */
export function useFrame(cb: (now: number) => void) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    return onFrame((now) => ref.current(now));
  }, []);
}
