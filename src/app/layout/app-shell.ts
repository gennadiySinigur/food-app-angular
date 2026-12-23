import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { I18nService } from '../core/i18n/i18n.service';
import { Button } from '../ui/button';
import { Icon } from '../ui/icon';
import { ToastOutlet } from '../ui/toast';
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

  protected focusMain(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('main');
    main?.focus();
    main?.scrollIntoView();
  }
}
