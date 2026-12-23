import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon, type IconName } from './icon';

/** A square 44px button with only an icon. The label is required for screen readers. */
@Component({
  selector: 'button[zkIconButton]',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'zk-icon-button',
    '[attr.aria-label]': 'label()',
    '[attr.title]': 'label()',
  },
  template: `<zk-icon [name]="zkIconButton()" [size]="20" />`,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: var(--zk-hit);
      height: var(--zk-hit);
      padding: 0;
      border: 1px solid transparent;
      border-radius: var(--zk-radius-control);
      background: transparent;
      color: var(--zk-text);
      cursor: pointer;
      transition: background-color var(--zk-duration) var(--zk-ease);
    }
    :host(:hover) {
      background: var(--zk-bg-subtle);
    }
    :host(.zk-icon-button--outlined) {
      border-color: var(--zk-field-border);
      background: var(--zk-bg);
    }
  `,
})
export class IconButton {
  readonly zkIconButton = input.required<IconName>();
  readonly label = input.required<string>();
}
