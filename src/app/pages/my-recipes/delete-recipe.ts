import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { MyRecipesService } from '../../core/api/my-recipes.service';
import { Login } from '../../core/auth/login';
import { sessionEnded } from '../../core/auth/session';
import { I18nService } from '../../core/i18n/i18n.service';
import type { MyRecipe } from '../../core/models/recipe';
import { ConfirmService } from '../../ui/dialog';
import { ToastService } from '../../ui/toast';

/**
 * Asks, then deletes exactly the recipe that was asked about. Each call holds
 * its own recipe and its own dialog answer, so a cancelled request can never
 * delete anything later (the old app deleted both A and B in that case).
 */
@Injectable({ providedIn: 'root' })
export class DeleteRecipe {
  private readonly api = inject(MyRecipesService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly login = inject(Login);
  private readonly i18n = inject(I18nService);

  /** True once the recipe is gone from the server (also when it already was). */
  async run(recipe: Pick<MyRecipe, 'id' | 'title'>): Promise<boolean> {
    const name = recipe.title;
    const ok = await this.confirm.confirm({
      title: this.i18n.t('myRecipes.deleteTitle', { name }),
      message: this.i18n.t('myRecipes.deleteText'),
      confirmLabel: this.i18n.t('myRecipes.delete'),
      danger: true,
    });
    if (!ok) {
      return false;
    }
    try {
      await firstValueFrom(this.api.delete(recipe.id), {
        defaultValue: undefined,
      });
    } catch (error) {
      if (sessionEnded(error)) {
        await this.askToLogIn(name);
        return false;
      }
      if (!(error instanceof HttpErrorResponse && error.status === 404)) {
        this.toasts.error(this.i18n.t('myRecipes.deleteFailed', { name }));
        return false;
      }
    }
    this.toasts.success(this.i18n.t('myRecipes.deleted', { name }));
    return true;
  }

  private async askToLogIn(name: string): Promise<void> {
    const ok = await this.confirm.confirm({
      title: this.i18n.t('auth.sessionEndedTitle'),
      message: this.i18n.t('myRecipes.deleteSessionEnded', { name }),
      confirmLabel: this.i18n.t('auth.login'),
    });
    if (ok) {
      await this.login.open();
    }
  }
}
