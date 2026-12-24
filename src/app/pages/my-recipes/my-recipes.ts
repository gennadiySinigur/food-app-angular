import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { MyRecipesService } from '../../core/api/my-recipes.service';
import { slowStart } from '../../core/api/slow-start';
import { I18nService } from '../../core/i18n/i18n.service';
import type { RecipeSummary } from '../../core/models/recipe';
import { Button } from '../../ui/button';
import { Input } from '../../ui/field';
import { Icon } from '../../ui/icon';
import { Skeleton } from '../../ui/skeleton';
import { EmptyState } from '../../ui/states';
import { safeExternalUrl } from '../recipe';
import { DeleteRecipe } from './delete-recipe';
import { LoadError } from './load-error';

@Component({
  selector: 'zk-my-recipes-page',
  imports: [RouterLink, Button, Icon, Input, Skeleton, EmptyState, LoadError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-recipes.html',
  styleUrl: './my-recipes.scss',
})
export default class MyRecipesPage {
  private readonly api = inject(MyRecipesService);
  private readonly deleter = inject(DeleteRecipe);
  protected readonly i18n = inject(I18nService);

  protected readonly recipes = rxResource({ stream: () => this.api.list() });
  protected readonly slow = slowStart(this.recipes.isLoading);
  protected readonly query = signal('');
  /** Ids with a delete on the way, so their buttons can't be pressed twice. */
  protected readonly deleting = signal<ReadonlySet<string>>(new Set());

  protected readonly all = computed(() =>
    this.recipes.hasValue() ? this.recipes.value() : [],
  );
  protected readonly shown = computed(() => {
    const q = this.query().trim().toLocaleLowerCase();
    return q
      ? this.all().filter((r) => r.title.toLocaleLowerCase().includes(q))
      : this.all();
  });
  protected readonly skeletons = [0, 1, 2];

  protected photo(recipe: RecipeSummary): string | null {
    return safeExternalUrl(recipe.imageAddress);
  }

  protected category(recipe: RecipeSummary): string {
    return recipe.category ? this.i18n.term('categories', recipe.category) : '';
  }

  protected onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected async remove(recipe: RecipeSummary): Promise<void> {
    if (this.deleting().has(recipe.id)) {
      return;
    }
    this.deleting.update((ids) => new Set(ids).add(recipe.id));
    try {
      if (await this.deleter.run(recipe)) {
        this.recipes.update((list) => list?.filter((r) => r.id !== recipe.id));
      }
    } finally {
      this.deleting.update((ids) => {
        const next = new Set(ids);
        next.delete(recipe.id);
        return next;
      });
    }
  }
}
