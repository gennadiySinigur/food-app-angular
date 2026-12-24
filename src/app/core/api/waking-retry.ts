import { HttpErrorResponse } from '@angular/common/http';
import {
  MonoTypeOperatorFunction,
  defer,
  retry,
  throwError,
  timer,
} from 'rxjs';

import { SLOW_START_MS } from './slow-start';

/** Pause before the next attempt. */
export const RETRY_PAUSE_MS = 3000;
/** No new attempt starts once this much time has passed since the first one. */
export const RETRY_WINDOW_MS = 90_000;

/**
 * Repeats a request that was cut off while food-api was waking up.
 *
 * Render holds the first request until the instance has started, which takes
 * about a minute, and the connection does not always survive that long. The
 * next attempt then usually finds the server up.
 *
 * Only a dropped connection or a gateway error counts, and only once an attempt
 * has taken SLOW_START_MS: without a network requests fail at once, and that
 * should show at once. Any answer from food-api itself (401, 404, 400, 500) is
 * final. Use it only for requests that are safe to repeat.
 */
export function retryWhileWaking<T>(): MonoTypeOperatorFunction<T> {
  return (request) =>
    defer(() => {
      const started = Date.now();
      let attemptStarted = started;
      let waking = false;
      return defer(() => {
        attemptStarted = Date.now();
        return request;
      }).pipe(
        retry({
          delay: (error: unknown) => {
            const now = Date.now();
            waking ||= now - attemptStarted >= SLOW_START_MS;
            return waking && cutOff(error) && now - started < RETRY_WINDOW_MS
              ? timer(RETRY_PAUSE_MS)
              : throwError(() => error);
          },
        }),
      );
    });
}

/** 0 is a dropped connection; the others come from the proxies in front of food-api. */
function cutOff(error: unknown): boolean {
  return (
    error instanceof HttpErrorResponse &&
    [0, 502, 503, 504].includes(error.status)
  );
}
