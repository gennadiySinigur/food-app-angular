import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A grey placeholder block shown while content loads. */
@Component({
  selector: 'zk-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[style.width]': 'width()',
    '[style.height]': 'height()',
    '[style.aspect-ratio]': 'aspectRatio()',
    '[style.border-radius]': 'radius()',
  },
  template: '',
  styles: `
    :host {
      display: block;
      background: var(--zk-bg-subtle);
      background-image: linear-gradient(
        90deg,
        transparent 0,
        rgb(255 255 255 / 0.45) 50%,
        transparent 100%
      );
      background-size: 200% 100%;
      background-repeat: no-repeat;
      animation: shimmer 1.4s ease-in-out infinite;
    }
    @keyframes shimmer {
      from {
        background-position: 150% 0;
      }
      to {
        background-position: -50% 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      :host {
        animation: none;
      }
    }
  `,
})
export class Skeleton {
  readonly width = input('100%');
  readonly height = input<string | null>('1em');
  readonly aspectRatio = input<string | null>(null);
  readonly radius = input('var(--zk-radius-control)');
}
