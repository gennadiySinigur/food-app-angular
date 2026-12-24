import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
} from '@angular/core';

import { I18nService } from '../core/i18n/i18n.service';
import { Button } from './button';
import { Icon } from './icon';

/** Shown when a list or search has nothing in it. Actions go in the content slot. */
@Component({
  selector: 'zk-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (level() === 1) {
      <h1 class="title title--page">{{ heading() }}</h1>
    } @else {
      <h2 class="title">{{ heading() }}</h2>
    }
    @if (text()) {
      <p class="text">{{ text() }}</p>
    }
    <div class="actions"><ng-content /></div>
  `,
  styleUrl: './states.scss',
})
export class EmptyState {
  readonly heading = input.required<string>();
  readonly text = input<string>();
  readonly level = input<1 | 2>(2);
}

/** Shown when a request failed, with a retry button. */
@Component({
  selector: 'zk-error-state',
  imports: [Button, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'alert' },
  template: `
    <zk-icon name="alert" [size]="28" class="icon" />
    <h2 class="title">{{ heading() || i18n.t('states.errorTitle') }}</h2>
    <p class="text">{{ text() || i18n.t('states.errorText') }}</p>
    <div class="actions">
      <button type="button" zkButton="secondary" (click)="retry.emit()">
        <zk-icon name="refresh" />
        {{ i18n.t('states.retry') }}
      </button>
    </div>
  `,
  styleUrl: './states.scss',
})
export class ErrorState {
  protected readonly i18n = inject(I18nService);
  readonly heading = input<string>();
  readonly text = input<string>();
  readonly retry = output<void>();
}
