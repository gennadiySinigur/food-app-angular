import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService, type TranslationKey } from '../core/i18n/i18n.service';
import { Button } from '../ui/button';
import { EmptyState } from '../ui/states';

/** Stands in for screens that later phases build. The route passes `titleKey`. */
@Component({
  selector: 'zk-placeholder-page',
  imports: [EmptyState, Button, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="zk-container page">
      <h1 class="title">{{ i18n.t(titleKey()) }}</h1>
      <zk-empty-state
        [heading]="i18n.t('placeholder.title')"
        [text]="i18n.t('placeholder.text')"
      >
        <a routerLink="/" zkButton="secondary">{{
          i18n.t('placeholder.back')
        }}</a>
      </zk-empty-state>
    </div>
  `,
  styles: `
    .page {
      display: flex;
      flex-direction: column;
      gap: var(--zk-space-6);
      padding-block: var(--zk-space-8) var(--zk-space-12);
    }
    .title {
      font-size: var(--zk-text-2xl);
    }
  `,
})
export default class PlaceholderPage {
  protected readonly i18n = inject(I18nService);
  readonly titleKey = input.required<TranslationKey>();
}
