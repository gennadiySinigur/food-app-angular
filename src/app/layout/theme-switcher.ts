import { CdkMenu, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';

import { I18nService } from '../core/i18n/i18n.service';
import {
  ThemePreference,
  ThemeService,
} from '../core/theme/theme.service';
import { Icon, IconName } from '../ui/icon';

const ICON: Record<ThemePreference, IconName> = {
  system: 'monitor',
  light: 'sun',
  dark: 'moon',
};

/** A button that opens Match device / Light / Dark. */
@Component({
  selector: 'zk-theme-switcher',
  imports: [Icon, CdkMenu, CdkMenuItemRadio, CdkMenuTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="trigger"
      [cdkMenuTriggerFor]="menu"
      [attr.aria-label]="label()"
      [attr.title]="label()"
    >
      <zk-icon [name]="icon[theme.preference()]" />
    </button>
    <ng-template #menu>
      <div class="menu" cdkMenu [attr.aria-label]="i18n.t('theme.label')">
        @for (option of theme.preferences; track option) {
          <button
            type="button"
            class="item"
            cdkMenuItemRadio
            [cdkMenuItemChecked]="option === theme.preference()"
            (cdkMenuItemTriggered)="theme.setPreference(option)"
          >
            <zk-icon [name]="icon[option]" />
            <span class="name">{{ i18n.t(\`theme.\${option}\`) }}</span>
            @if (option === theme.preference()) {
              <zk-icon name="check" class="tick" />
            }
          </button>
        }
      </div>
    </ng-template>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    .trigger {
      display: inline-grid;
      place-items: center;
      width: var(--zk-hit);
      height: var(--zk-hit);
      border: 0;
      border-radius: var(--zk-radius-control);
      background: transparent;
      color: var(--zk-text);
      cursor: pointer;
    }
    .trigger:hover,
    .trigger[aria-expanded='true'] {
      background: var(--zk-bg-subtle);
    }
    .menu {
      display: flex;
      flex-direction: column;
      min-width: 200px;
      max-width: calc(100vw - 32px);
      margin-top: var(--zk-space-1);
      padding: var(--zk-space-2);
      border-radius: var(--zk-radius-control);
      background: var(--zk-surface);
      color: var(--zk-text);
      box-shadow: var(--zk-shadow-pop);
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
      color: inherit;
      font-weight: 600;
      text-align: start;
      cursor: pointer;
    }
    .item:hover,
    .item:focus {
      background: var(--zk-bg-subtle);
    }
    .name {
      flex: 1 1 auto;
    }
    .tick {
      color: var(--zk-accent);
    }
  `,
})
export class ThemeSwitcher {
  protected readonly i18n = inject(I18nService);
  protected readonly theme = inject(ThemeService);
  protected readonly icon = ICON;

  protected readonly label = computed(() =>
    this.i18n.t('theme.current', {
      name: this.i18n.t(`theme.${this.theme.preference()}`),
    }),
  );
}
