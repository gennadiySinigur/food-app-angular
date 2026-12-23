import { TestBed } from '@angular/core/testing';

import { ToastService } from './toast';

describe('ToastService', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows a toast and hides it after a while', () => {
    const toasts = TestBed.inject(ToastService);
    toasts.success('Saved');
    expect(toasts.toasts().map((t) => t.message)).toEqual(['Saved']);
    vi.advanceTimersByTime(5000);
    expect(toasts.toasts()).toEqual([]);
  });

  it('keeps at most three on screen', () => {
    const toasts = TestBed.inject(ToastService);
    ['a', 'b', 'c', 'd'].forEach((m) => toasts.show('info', m));
    expect(toasts.toasts().map((t) => t.message)).toEqual(['b', 'c', 'd']);
  });

  it('can be dismissed', () => {
    const toasts = TestBed.inject(ToastService);
    const id = toasts.error('Failed');
    toasts.dismiss(id);
    expect(toasts.toasts()).toEqual([]);
  });
});
