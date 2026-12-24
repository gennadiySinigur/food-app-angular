import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { I18nService, type TranslationKey } from './i18n.service';

/**
 * Route `title` values are translation keys. The page title follows the
 * current language, so it changes when the user switches language.
 *
 * A page can name what it shows (a recipe's name) with `pageTitle()`; that
 * name then takes the place of the route's generic title.
 */
@Injectable({ providedIn: 'root' })
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly i18n = inject(I18nService);
  private readonly key = signal<TranslationKey | null>(null);
  private readonly detail = signal<string | null>(null);

  constructor() {
    super();
    effect(() => {
      const appName = this.i18n.t('app.name');
      const detail = this.detail();
      const key = this.key();
      const page = detail ?? (key ? this.i18n.t(key) : null);
      this.title.setTitle(page ? `${page} · ${appName}` : appName);
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.key.set(
      (this.buildTitle(snapshot) as TranslationKey | undefined) ?? null,
    );
  }

  /** @internal Use `pageTitle()` from a page. */
  setDetail(detail: string | null): void {
    this.detail.set(detail);
  }

  /** @internal */
  currentDetail(): string | null {
    return this.detail();
  }
}

/**
 * Names the page in the browser tab, for example with the recipe it shows.
 * Call it in a page's constructor. Until the text is known (or when it is
 * empty) the route's own title is used; leaving the page clears it.
 */
export function pageTitle(text: () => string | null | undefined): void {
  const strategy = inject(TranslatedTitleStrategy);
  let mine: string | null = null;
  effect(() => {
    mine = text()?.trim() || null;
    strategy.setDetail(mine);
  });
  inject(DestroyRef).onDestroy(() => {
    // The next page may already have set its own name.
    if (strategy.currentDetail() === mine) {
      strategy.setDetail(null);
    }
  });
}
