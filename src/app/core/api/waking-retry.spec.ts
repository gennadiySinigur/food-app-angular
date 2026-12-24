import { HttpErrorResponse } from '@angular/common/http';
import { Observable, defer, of, switchMap, throwError, timer } from 'rxjs';

import {
  RETRY_PAUSE_MS,
  RETRY_WINDOW_MS,
  retryWhileWaking,
} from './waking-retry';

describe('retryWhileWaking', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const failAfter = (ms: number, status: number): Observable<never> =>
    timer(ms).pipe(
      switchMap(() => throwError(() => new HttpErrorResponse({ status }))),
    );

  /** Runs through `answers`, one per attempt; the last one repeats. */
  function run(...answers: Observable<string>[]) {
    const seen = { attempts: 0, value: '', error: undefined as unknown };
    defer(() => answers[Math.min(seen.attempts++, answers.length - 1)])
      .pipe(retryWhileWaking())
      .subscribe({
        next: (value) => (seen.value = value),
        error: (error: unknown) => (seen.error = error),
      });
    return seen;
  }

  it.each([0, 502, 503, 504])(
    'repeats a request cut off with %i while the server wakes up',
    (status) => {
      const seen = run(failAfter(51_000, status), of('recipes'));
      vi.advanceTimersByTime(51_000);
      expect(seen).toMatchObject({ attempts: 1, value: '', error: undefined });
      vi.advanceTimersByTime(RETRY_PAUSE_MS);
      expect(seen).toMatchObject({ attempts: 2, value: 'recipes' });
    },
  );

  it('shows at once that there is no connection', () => {
    const seen = run(failAfter(20, 0));
    vi.advanceTimersByTime(20);
    expect(seen.attempts).toBe(1);
    expect(seen.error).toBeInstanceOf(HttpErrorResponse);
  });

  it.each([400, 401, 404, 500])('takes %i as the final answer', (status) => {
    const seen = run(failAfter(55_000, status));
    vi.advanceTimersByTime(200_000);
    expect(seen.attempts).toBe(1);
    expect((seen.error as HttpErrorResponse).status).toBe(status);
  });

  it('takes an ended session as the final answer, however long it took', () => {
    const ended = Object.assign(new Error(), { error: 'login_required' });
    const seen = run(
      timer(20_000).pipe(switchMap(() => throwError(() => ended))),
    );
    vi.advanceTimersByTime(200_000);
    expect(seen).toMatchObject({ attempts: 1, error: ended });
  });

  it('keeps trying through quick failures after a slow one, then gives up', () => {
    const seen = run(failAfter(51_000, 0), failAfter(100, 502));
    vi.advanceTimersByTime(RETRY_WINDOW_MS - 1000);
    expect(seen.attempts).toBeGreaterThan(5);
    expect(seen.error).toBeUndefined();

    vi.advanceTimersByTime(RETRY_PAUSE_MS + 1000);
    expect((seen.error as HttpErrorResponse).status).toBe(502);
    const attempts = seen.attempts;
    vi.advanceTimersByTime(200_000);
    expect(seen.attempts).toBe(attempts);
  });
});
