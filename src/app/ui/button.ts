import { Directive, booleanAttribute, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

/**
 * Applies the shared button look to a <button> or <a>.
 * Usage: <button zkButton="primary">Save</button>
 */
@Directive({
  selector: 'button[zkButton], a[zkButton]',
  host: { '[class]': 'classes()' },
})
export class Button {
  readonly variant = input<ButtonVariant, ButtonVariant | ''>('secondary', {
    alias: 'zkButton',
    transform: (value) => value || 'secondary',
  });
  readonly block = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(
    () =>
      `zk-btn zk-btn--${this.variant()}${this.block() ? ' zk-btn--block' : ''}`,
  );
}
