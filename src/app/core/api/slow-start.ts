import { Signal, effect, signal } from '@angular/core';

/** How long a request may take before we explain that the server is waking up. */
export const SLOW_START_MS = 5000;

/**
 * True once `loading` has been true for SLOW_START_MS without a break.
 * The free Render instance sleeps when idle and can take a minute or two to wake.
 * Call in an injection context.
 */
export function slowStart(loading: Signal<boolean>, delay = SLOW_START_MS) {
  const slow = signal(false);
  effect((onCleanup) => {
    if (!loading()) {
      slow.set(false);
      return;
    }
    const timer = setTimeout(() => slow.set(true), delay);
    onCleanup(() => clearTimeout(timer));
  });
  return slow.asReadonly();
}
