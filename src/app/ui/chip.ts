import { Directive, booleanAttribute, input } from '@angular/core';

/** A filter chip: <button zkChip [selected]="on">Beef</button> */
@Directive({
  selector: 'button[zkChip]',
  host: {
    class: 'zk-chip',
    type: 'button',
    '[attr.aria-pressed]': 'selected()',
  },
})
export class Chip {
  readonly selected = input(false, { transform: booleanAttribute });
}
