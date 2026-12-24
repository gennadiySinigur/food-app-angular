import {
  ChangeDetectionStrategy,
  Component,
  Injectable,
  inject,
  signal,
} from '@angular/core';

import { I18nService } from '../core/i18n/i18n.service';
import { Icon } from './icon';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

const DEFAULT_DURATION = 5000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  readonly toasts = signal<readonly Toast[]>([]);

  show(kind: ToastKind, message: string, duration = DEFAULT_DURATION): number {
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-2), { id, kind, message }]);
    if (duration > 0) {
      this.timers.set(
        id,
        setTimeout(() => this.dismiss(id), duration),
      );
    }
    return id;
  }

  success(message: string): number {
    return this.show('success', message);
  }

  error(message: string): number {
    return this.show('error', message, 8000);
  }

  dismiss(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.toasts.update((list) => list.filter((toast) => toast.id !== id));
  }
}

/** Renders toasts. Placed once in the app shell. */
@Component({
  selector: 'zk-toast-outlet',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="region" aria-live="polite" aria-atomic="false">
      @for (toast of toasts.toasts(); track toast.id) {
        <div
          class="toast"
          [class]="'toast toast--' + toast.kind"
          [attr.role]="toast.kind === 'error' ? 'alert' : 'status'"
        >
          <zk-icon [name]="toast.kind === 'error' ? 'alert' : 'check'" />
          <p class="message">{{ toast.message }}</p>
          <button
            type="button"
            class="close"
            [attr.aria-label]="i18n.t('toast.dismiss')"
            (click)="toasts.dismiss(toast.id)"
          >
            <zk-icon name="x" [size]="18" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .region {
      position: fixed;
      z-index: 1100;
      inset-inline: var(--zk-space-4);
      bottom: calc(88px + env(safe-area-inset-bottom));
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--zk-space-2);
      pointer-events: none;
    }
    @media (min-width: 768px) {
      .region {
        bottom: var(--zk-space-6);
        inset-inline: auto var(--zk-space-6);
        align-items: flex-end;
      }
    }
    .toast {
      display: flex;
      align-items: center;
      gap: var(--zk-space-3);
      width: min(440px, 100%);
      min-height: 52px;
      padding: var(--zk-space-2) var(--zk-space-2) var(--zk-space-2)
        var(--zk-space-4);
      border-radius: var(--zk-radius-control);
      background: var(--zk-inverse-bg);
      color: var(--zk-inverse-text);
      box-shadow: var(--zk-shadow-pop);
      pointer-events: auto;
      animation: rise var(--zk-duration) var(--zk-ease);
    }
    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
    .toast--success zk-icon {
      color: var(--zk-inverse-success);
    }
    .toast--error zk-icon {
      color: var(--zk-inverse-danger);
    }
    .message {
      flex: 1 1 auto;
      min-width: 0;
    }
    .close {
      flex: none;
      display: grid;
      place-items: center;
      width: var(--zk-hit);
      height: var(--zk-hit);
      border: 0;
      border-radius: var(--zk-radius-control);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }
    .close:hover {
      background: var(--zk-inverse-hover);
    }
  `,
})
export class ToastOutlet {
  protected readonly toasts = inject(ToastService);
  protected readonly i18n = inject(I18nService);
}
