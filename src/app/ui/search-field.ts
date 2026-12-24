import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';

import { Icon } from './icon';

/** The large search box used on Discover and Search. */
@Component({
  selector: 'zk-search-field',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form role="search" (submit)="onSubmit($event)">
      <label
        class="label"
        [class.zk-visually-hidden]="hideLabel()"
        [attr.for]="inputId()"
        >{{ label() }}</label
      >
      <div class="box">
        <zk-icon name="search" [size]="24" class="icon" />
        <input
          #field
          class="zk-control input"
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          [id]="inputId()"
          [value]="value()"
          [placeholder]="placeholder()"
          [attr.aria-describedby]="hint() ? inputId() + '-hint' : null"
          (input)="value.set(field.value)"
        />
      </div>
      @if (hint()) {
        <p class="hint" [id]="inputId() + '-hint'">{{ hint() }}</p>
      }
    </form>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .label {
      display: block;
      margin-bottom: var(--zk-space-2);
      font-size: 0.9375rem;
      font-weight: 600;
    }
    .box {
      position: relative;
    }
    .icon {
      position: absolute;
      left: 16px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--zk-text-muted);
      pointer-events: none;
    }
    .input {
      min-height: 56px;
      padding-left: 52px;
    }
    .input[aria-invalid] {
      padding-left: 51px;
    }
    .hint {
      margin-top: var(--zk-space-2);
      color: var(--zk-text-muted);
      font-size: var(--zk-text-sm);
    }
  `,
})
export class SearchField {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly placeholder = input('');
  readonly hint = input<string>();
  readonly hideLabel = input(false, { transform: booleanAttribute });
  readonly value = model('');
  readonly submitted = output<string>();

  private readonly field =
    viewChild.required<ElementRef<HTMLInputElement>>('field');

  focus(): void {
    const el = this.field().nativeElement;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.submitted.emit(this.value());
  }
}
