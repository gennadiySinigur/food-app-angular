import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRouteSnapshot,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '@auth0/auth0-angular';

import { sessionEnded } from '../core/auth/session';
import { I18nService } from '../core/i18n/i18n.service';
import { Button } from '../ui/button';
import { Icon } from '../ui/icon';
import { ToastOutlet, ToastService } from '../ui/toast';
import { LanguageSwitcher } from './language-switcher';
import { ProfileMenu } from './profile-menu';
import { ThemeSwitcher } from './theme-switcher';
import { ThemeService } from '../core/theme/theme.service';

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
    ThemeSwitcher,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell {
  protected readonly i18n = inject(I18nService);
  protected readonly year = new Date().getFullYear();
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  /**
   * Pages with `data: { bare: true }` (cooking mode) fill the screen on their
   * own: no header, footer or tab bar.
   */
  protected readonly bare = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => isBare(this.router.routerState.snapshot.root)),
    ),
    { initialValue: false },
  );

  constructor() {
    // Start the theme even on pages without a switcher (cooking mode).
    inject(ThemeService);

    // Auth0 sends sign-in failures back as ?error=… on the callback. Say so
    // instead of leaving the user on the page with the Log in button again.
    // No session yet is normal, and when one has ended the page that needed it
    // asks to log in again.
    inject(AuthService)
      .error$.pipe(takeUntilDestroyed())
      .subscribe((error) => {
        if (!sessionEnded(error)) {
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

function isBare(route: ActivatedRouteSnapshot): boolean {
  let current: ActivatedRouteSnapshot | null = route;
  while (current) {
    if (current.data['bare']) {
      return true;
    }
    current = current.firstChild;
  }
  return false;
}
