import { DIALOG_DATA, Dialog, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  Injectable,
  InjectionToken,
  inject,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { I18nService } from '../core/i18n/i18n.service';
import { Button } from './button';

const CONFIRM_TITLE_ID = new InjectionToken<string>('CONFIRM_TITLE_ID');

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
}

@Component({
  selector: 'zk-confirm-dialog',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="title" [id]="titleId">{{ data.title }}</h2>
    @if (data.message) {
      <p class="message">{{ data.message }}</p>
    }
    <div class="actions">
      <button
        type="button"
        zkButton="secondary"
        (click)="ref.close(false)"
        cdkFocusInitial
      >
        {{ data.cancelLabel ?? i18n.t('dialog.cancel') }}
      </button>
      <button
        type="button"
        [zkButton]="data.danger ? 'danger' : 'primary'"
        (click)="ref.close(true)"
      >
        {{ data.confirmLabel }}
      </button>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--zk-space-4);
      width: min(440px, calc(100vw - 32px));
      padding: var(--zk-space-6);
      border-radius: var(--zk-radius-card);
      background: var(--zk-bg);
      color: var(--zk-text);
      box-shadow: var(--zk-shadow-pop);
      animation: rise var(--zk-duration) var(--zk-ease);
    }
    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
    .title {
      font-size: var(--zk-text-xl);
    }
    .message {
      color: var(--zk-text-muted);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--zk-space-3);
      margin-top: var(--zk-space-2);
    }
  `,
})
export class ConfirmDialog {
  protected readonly data = inject<ConfirmOptions>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly i18n = inject(I18nService);
  protected readonly titleId = inject(CONFIRM_TITLE_ID);
}

let nextId = 0;

/**
 * Opens a confirmation dialog. Every call gets its own dialog and its own answer,
 * so an earlier cancelled dialog can never confirm a later action.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(Dialog);

  async confirm(options: ConfirmOptions): Promise<boolean> {
    const titleId = `zk-dialog-title-${nextId++}`;
    const ref = this.dialog.open<boolean, ConfirmOptions, ConfirmDialog>(
      ConfirmDialog,
      {
        data: options,
        ariaLabelledBy: titleId,
        providers: [{ provide: CONFIRM_TITLE_ID, useValue: titleId }],
        role: 'alertdialog',
        ariaModal: true,
        backdropClass: 'zk-dialog-backdrop',
        panelClass: 'zk-dialog-panel',
        autoFocus: 'first-tabbable',
        restoreFocus: true,
      },
    );
    const result = await firstValueFrom(ref.closed);
    return result === true;
  }
}
