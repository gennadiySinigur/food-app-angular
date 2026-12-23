import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  input,
} from '@angular/core';

/**
 * Label, hint and error around one form control.
 * The control needs id = `for`; aria-describedby is set by the zkInput directive.
 */
@Component({
  selector: 'zk-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="label" [attr.for]="for()">{{ label() }}</label>
    @if (hint()) {
      <p class="hint" [id]="for() + '-hint'">{{ hint() }}</p>
    }
    <ng-content />
    @if (error()) {
      <p class="error" [id]="for() + '-error'">{{ error() }}</p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--zk-space-2);
      min-width: 0;
    }
    .label {
      font-size: 0.9375rem;
      font-weight: 600;
    }
    .hint {
      color: var(--zk-text-muted);
      font-size: var(--zk-text-sm);
    }
    .error {
      color: var(--zk-danger);
      font-size: var(--zk-text-sm);
      font-weight: 600;
    }
  `,
})
export class Field {
  readonly for = input.required<string>();
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>();
}

/** Styles input, select and textarea, and links them to the hint and error of a zk-field. */
@Directive({
  selector: 'input[zkInput], select[zkInput], textarea[zkInput]',
  host: {
    class: 'zk-control',
    '[attr.aria-invalid]': 'invalid() || null',
    '[attr.aria-describedby]': 'describedBy() || null',
  },
})
export class Input {
  readonly invalid = input(false);
  readonly describedBy = input<string>();
}
