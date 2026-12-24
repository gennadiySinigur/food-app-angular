import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import {
  DOCUMENT,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '@auth0/auth0-angular';

import { I18nService } from '../core/i18n/i18n.service';
import { Button } from '../ui/button';
import { Icon } from '../ui/icon';

/** Log in button, or the signed-in user's menu with Log out. */
@Component({
  selector: 'zk-profile-menu',
  imports: [Button, Icon, CdkMenu, CdkMenuItem, CdkMenuTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (user(); as user) {
      <button
        type="button"
        class="avatar-button"
        [cdkMenuTriggerFor]="menu"
        [attr.aria-label]="i18n.t('auth.profile')"
      >
        @if (user.picture) {
          <img
            class="avatar"
            [src]="user.picture"
            alt=""
            width="32"
            height="32"
            referrerpolicy="no-referrer"
          />
        } @else {
          <span class="avatar avatar--initial" aria-hidden="true">{{
            initial()
          }}</span>
        }
        <zk-icon name="chevronDown" [size]="16" />
      </button>
      <ng-template #menu>
        <div class="menu" cdkMenu>
          <p class="who">
            {{ i18n.t('auth.signedInAs', { name: displayName() }) }}
          </p>
          <button
            type="button"
            class="item"
            cdkMenuItem
            (cdkMenuItemTriggered)="logout()"
          >
            <zk-icon name="logOut" />
            {{ i18n.t('auth.logout') }}
          </button>
        </div>
      </ng-template>
    } @else {
      <button type="button" zkButton="secondary" (click)="login()">
        <zk-icon name="logIn" />
        {{ i18n.t('auth.login') }}
      </button>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    .avatar-button {
      display: inline-flex;
      align-items: center;
      gap: var(--zk-space-1);
      min-height: var(--zk-hit);
      padding: 0 var(--zk-space-2) 0 var(--zk-space-1);
      border: 1px solid transparent;
      border-radius: var(--zk-radius-pill);
      background: transparent;
      cursor: pointer;
    }
    .avatar-button:hover,
    .avatar-button[aria-expanded='true'] {
      background: var(--zk-bg-subtle);
    }
    .avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      object-fit: cover;
    }
    .avatar--initial {
      display: grid;
      place-items: center;
      background: var(--zk-accent);
      color: var(--zk-on-accent);
      font-weight: 700;
    }
    .menu {
      display: flex;
      flex-direction: column;
      min-width: 220px;
      max-width: calc(100vw - 32px);
      margin-top: var(--zk-space-1);
      padding: var(--zk-space-2);
      border-radius: var(--zk-radius-control);
      background: var(--zk-bg);
      color: var(--zk-text);
      box-shadow: var(--zk-shadow-pop);
    }
    .who {
      padding: var(--zk-space-2) var(--zk-space-3);
      color: var(--zk-text-muted);
      font-size: var(--zk-text-sm);
      overflow-wrap: anywhere;
    }
    .item {
      display: flex;
      align-items: center;
      gap: var(--zk-space-3);
      min-height: var(--zk-hit);
      padding: 0 var(--zk-space-3);
      border: 0;
      border-radius: 6px;
      background: transparent;
      font-weight: 600;
      text-align: start;
      cursor: pointer;
    }
    .item:hover,
    .item:focus {
      background: var(--zk-bg-subtle);
    }
  `,
})
export class ProfileMenu {
  private readonly auth = inject(AuthService);
  private readonly document = inject(DOCUMENT);
  protected readonly i18n = inject(I18nService);

  protected readonly user = toSignal(this.auth.user$, { initialValue: null });
  protected readonly displayName = computed(() => {
    const user = this.user();
    return user?.name || user?.nickname || user?.email || '';
  });
  protected readonly initial = computed(
    () => this.displayName().charAt(0).toUpperCase() || '?',
  );

  protected login(): void {
    this.auth.loginWithRedirect({
      appState: {
        target: this.document.location.pathname + this.document.location.search,
      },
      authorizationParams: { ui_locales: this.i18n.language() },
    });
  }

  protected logout(): void {
    this.auth.logout({
      logoutParams: { returnTo: this.document.location.origin },
    });
  }
}
