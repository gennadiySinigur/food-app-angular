import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';

import { Login } from '../../core/auth/login';
import { sessionEnded } from '../../core/auth/session';
import { I18nService } from '../../core/i18n/i18n.service';
import { Button } from '../../ui/button';
import { Icon } from '../../ui/icon';
import { EmptyState, ErrorState } from '../../ui/states';

/** Why the user's recipes didn't load: log in again, or try again. */
@Component({
  selector: 'zk-load-error',
  imports: [Button, Icon, EmptyState, ErrorState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loginNeeded()) {
      <zk-empty-state
        role="alert"
        [heading]="i18n.t('auth.sessionEndedTitle')"
        [text]="i18n.t('auth.sessionEndedText')"
      >
        <button type="button" zkButton="primary" (click)="login.open()">
          <zk-icon name="logIn" />
          {{ i18n.t('auth.login') }}
        </button>
      </zk-empty-state>
    } @else {
      <zk-error-state (retry)="retry.emit()" />
    }
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class LoadError {
  protected readonly i18n = inject(I18nService);
  protected readonly login = inject(Login);

  readonly error = input.required<unknown>();
  readonly retry = output<void>();

  protected readonly loginNeeded = computed(() => sessionEnded(this.error()));
}
