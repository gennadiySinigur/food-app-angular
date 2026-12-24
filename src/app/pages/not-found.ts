import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '../core/i18n/i18n.service';
import { Button } from '../ui/button';
import { EmptyState } from '../ui/states';

@Component({
  selector: 'zk-not-found-page',
  imports: [EmptyState, Button, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="zk-container page">
      <p class="code" aria-hidden="true">404</p>
      <zk-empty-state
        [level]="1"
        [heading]="i18n.t('notFound.title')"
        [text]="i18n.t('notFound.text')"
      >
        <a routerLink="/" zkButton="primary">{{ i18n.t('notFound.action') }}</a>
      </zk-empty-state>
    </div>
  `,
  styles: `
    .page {
      display: flex;
      flex-direction: column;
      gap: var(--zk-space-4);
      padding-block: var(--zk-space-12);
    }
    .code {
      color: var(--zk-accent);
      font-size: var(--zk-text-3xl);
      font-weight: 700;
      letter-spacing: -0.03em;
    }
  `,
})
export default class NotFoundPage {
  protected readonly i18n = inject(I18nService);
}
