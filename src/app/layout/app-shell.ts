import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@auth0/auth0-angular';

import { I18nService } from '../core/i18n/i18n.service';
import { Button } from '../ui/button';
import { Icon } from '../ui/icon';
import { ToastOutlet, ToastService } from '../ui/toast';
import { LanguageSwitcher } from './language-switcher';
import { ProfileMenu } from './profile-menu';

@Component({
  selector: 'zk-app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    Button,
    Icon,
    ToastOutlet,
    LanguageSwitcher,
    ProfileMenu,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell {
  protected readonly i18n = inject(I18nService);
  protected readonly year = new Date().getFullYear();
  private readonly toasts = inject(ToastService);

  constructor() {
    // Auth0 sends sign-in failures back as ?error=… on the callback. Say so
    // instead of leaving the user on the page with the Log in button again.
    // "login_required" only means there is no session yet, which is normal.
    inject(AuthService)
      .error$.pipe(takeUntilDestroyed())
      .subscribe((error) => {
        if ((error as { error?: string }).error !== 'login_required') {
          this.toasts.error(this.i18n.t('auth.loginFailed'));
        }
      });
  }

  protected focusMain(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('main');
    main?.focus();
    main?.scrollIntoView();
  }
}
