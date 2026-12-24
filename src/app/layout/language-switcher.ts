import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { I18nService, isLanguage } from '../core/i18n/i18n.service';
import { Input } from '../ui/field';

@Component({
  selector: 'zk-language-switcher',
  imports: [Input],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <select
      zkInput
      class="select"
      [attr.aria-label]="i18n.t('language.label')"
      [value]="i18n.language()"
      (change)="onChange($event)"
    >
      @for (lang of i18n.languages; track lang) {
        <option
          [value]="lang"
          [selected]="lang === i18n.language()"
          [attr.lang]="lang"
        >
          {{ i18n.t(\`language.\${lang}\`) }}
        </option>
      }
    </select>
  `,
  styles: `
    :host {
      display: inline-block;
    }
    .select {
      width: auto;
      min-height: var(--zk-hit);
      padding-block: 8px;
      font-weight: 600;
    }
  `,
})
export class LanguageSwitcher {
  protected readonly i18n = inject(I18nService);

  protected onChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (isLanguage(value)) {
      this.i18n.setLanguage(value);
    }
  }
}
