import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { IngredientChecks } from '../../core/cooking/ingredient-checks';
import { I18nService } from '../../core/i18n/i18n.service';
import { Button } from '../../ui/button';
import { Icon } from '../../ui/icon';
import { ToastService } from '../../ui/toast';

export interface CookIngredient {
  name: string;
  measure: string | null;
}

/** How far a finger has to travel sideways to count as a swipe. */
const SWIPE_PX = 60;

/**
 * One step per screen, in large type, for following a recipe at the stove.
 * Screen 0 is the ingredient checklist; screens 1…n are the steps. The
 * screen number lives in `?step=` (replaced, not pushed), so a reload keeps
 * the place and the browser's Back leaves cooking mode in one press.
 * The screen is kept awake where the browser supports the Wake Lock API.
 */
@Component({
  selector: 'zk-cook-mode',
  imports: [RouterLink, Button, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cook-mode.html',
  styleUrl: './cook-mode.scss',
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class CookMode {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly checks = inject(IngredientChecks);
  private readonly toasts = inject(ToastService);
  private readonly document = inject(DOCUMENT);
  protected readonly i18n = inject(I18nService);

  readonly heading = input.required<string>();
  /** Language of the recipe text, when it differs from the interface. */
  readonly lang = input<string | null>(null);
  readonly ingredients = input.required<readonly CookIngredient[]>();
  readonly steps = input.required<readonly string[]>();
  /** Key for the shared ingredient ticks, e.g. `meal:52874`. */
  readonly checksKey = input.required<string>();
  /** Where Close and Finish go: the recipe page. */
  readonly backLink = input.required<readonly unknown[]>();
  /** The `?step=` query parameter. */
  readonly start = input<string | undefined>();

  private readonly index = linkedSignal(() => {
    const n = Number.parseInt(this.start() ?? '', 10);
    return Number.isFinite(n) ? n : 0;
  });

  /** 0 for the ingredient checklist, 1…total for the steps. */
  protected readonly current = computed(() =>
    Math.min(Math.max(this.index(), 0), this.total()),
  );
  protected readonly total = computed(() => this.steps().length);
  protected readonly isLast = computed(() => this.current() >= this.total());
  protected readonly stepText = computed(
    () => this.steps()[this.current() - 1] ?? '',
  );
  protected readonly percent = computed(() =>
    this.total() ? (this.current() / this.total()) * 100 : 100,
  );
  protected readonly checked = computed(() =>
    this.checks.checked(this.checksKey()),
  );
  protected readonly progress = computed(() => {
    const total = this.ingredients().length;
    const done = this.checked().size;
    return done
      ? this.i18n.plural('count.ready', total, { done })
      : this.i18n.plural('count.ingredients', total);
  });
  protected readonly nextLabel = computed(() => {
    if (this.isLast()) {
      return this.i18n.t('cook.finish');
    }
    return this.current() === 0
      ? this.i18n.t('cook.begin')
      : this.i18n.t('cook.next');
  });

  /** True while the browser is holding the screen on. */
  protected readonly awake = signal(false);
  private lock: WakeLockSentinel | null = null;
  private destroyed = false;
  private touch: { x: number; y: number } | null = null;

  constructor() {
    const onVisible = () => {
      // Browsers drop the lock when the tab is hidden; take it again.
      if (this.document.visibilityState === 'visible') {
        void this.keepAwake();
      }
    };
    afterNextRender(() => {
      void this.keepAwake();
      this.document.addEventListener('visibilitychange', onVisible);
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.document.removeEventListener('visibilitychange', onVisible);
      void this.lock?.release().catch(() => undefined);
      this.lock = null;
    });
  }

  protected toggle(index: number): void {
    this.checks.toggle(this.checksKey(), index);
  }

  protected previous(): void {
    if (this.current() > 0) {
      this.go(this.current() - 1);
    }
  }

  protected next(): void {
    if (this.isLast()) {
      void this.finish();
    } else {
      this.go(this.current() + 1);
    }
  }

  protected showIngredients(): void {
    this.go(0);
  }

  protected onKey(event: KeyboardEvent): void {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    const target = event.target;
    const typing =
      target instanceof Element &&
      !!target.closest('input, textarea, select, [contenteditable]');
    if (event.key === 'Escape') {
      void this.router.navigate([...this.backLink()]);
    } else if (typing) {
      return;
    } else if (event.key === 'ArrowRight' && !this.isLast()) {
      event.preventDefault();
      this.go(this.current() + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.previous();
    }
  }

  protected pointerDown(event: PointerEvent): void {
    this.touch =
      event.pointerType === 'mouse'
        ? null
        : { x: event.clientX, y: event.clientY };
  }

  protected pointerUp(event: PointerEvent): void {
    const start = this.touch;
    this.touch = null;
    if (!start) {
      return;
    }
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dy) > Math.abs(dx)) {
      return;
    }
    if (dx < 0 && !this.isLast()) {
      this.go(this.current() + 1);
    } else if (dx > 0) {
      this.previous();
    }
  }

  private go(index: number): void {
    this.index.set(index);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { step: index || null },
      replaceUrl: true,
    });
  }

  private async finish(): Promise<void> {
    this.checks.clear(this.checksKey());
    this.toasts.success(this.i18n.t('cook.done'));
    await this.router.navigate([...this.backLink()]);
  }

  private async keepAwake(): Promise<void> {
    const wakeLock = this.document.defaultView?.navigator.wakeLock;
    if (!wakeLock || this.destroyed || (this.lock && !this.lock.released)) {
      return;
    }
    try {
      const lock = await wakeLock.request('screen');
      if (this.destroyed) {
        await lock.release();
        return;
      }
      this.lock = lock;
      this.awake.set(true);
      lock.addEventListener('release', () => this.awake.set(false));
    } catch {
      // Battery saver or a denied permission: cooking works, the screen may dim.
      this.awake.set(false);
    }
  }
}
