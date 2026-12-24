import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';

import { MyRecipesService } from '../../core/api/my-recipes.service';
import { slowStart } from '../../core/api/slow-start';
import { IngredientChecks } from '../../core/cooking/ingredient-checks';
import { I18nService } from '../../core/i18n/i18n.service';
import { pageTitle } from '../../core/i18n/title-strategy';
import { Button } from '../../ui/button';
import { Icon } from '../../ui/icon';
import { Skeleton } from '../../ui/skeleton';
import { EmptyState } from '../../ui/states';
import { safeExternalUrl } from '../recipe';
import { DeleteRecipe } from './delete-recipe';
import { LoadError } from './load-error';

/** One of the user's own recipes, shown as they typed it. */
@Component({
  selector: 'zk-my-recipe-page',
  imports: [RouterLink, Button, Icon, Skeleton, EmptyState, LoadError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-recipe.html',
  styleUrls: ['../recipe.scss', './my-recipe.scss'],
})
export default class MyRecipePage {
  private readonly api = inject(MyRecipesService);
  private readonly deleter = inject(DeleteRecipe);
  private readonly router = inject(Router);
  private readonly checks = inject(IngredientChecks);
  protected readonly i18n = inject(I18nService);

  /** Route parameter. */
  readonly id = input.required<string>();

  protected readonly recipe = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.get(params),
  });
  protected readonly slow = slowStart(this.recipe.isLoading);
  protected readonly deleting = signal(false);
  protected readonly photoFailed = linkedSignal({
    source: () => this.id(),
    computation: () => false,
  });

  protected readonly data = computed(() =>
    this.recipe.hasValue() ? this.recipe.value() : null,
  );
  /** The tab shows the recipe's name. */
  private readonly tabTitle = pageTitle(() => this.data()?.title);
  protected readonly notFound = computed(() => {
    const error = this.recipe.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });
  protected readonly photo = computed(() =>
    this.photoFailed() ? null : safeExternalUrl(this.data()?.imageAddress),
  );
  protected readonly category = computed(() => {
    const category = this.data()?.category;
    return category ? this.i18n.term('categories', category) : '';
  });

  /** Ticks are shared with cooking mode. */
  protected readonly checked = computed(() =>
    this.checks.checked('mine:' + this.id()),
  );
  protected readonly progress = computed(() => {
    const total = this.data()?.ingredients.length ?? 0;
    const done = this.checked().size;
    return done
      ? this.i18n.plural('count.ready', total, { done })
      : this.i18n.plural('count.ingredients', total);
  });

  protected toggle(index: number): void {
    this.checks.toggle('mine:' + this.id(), index);
  }

  protected async remove(): Promise<void> {
    const recipe = this.data();
    if (!recipe || this.deleting()) {
      return;
    }
    this.deleting.set(true);
    try {
      if (await this.deleter.run(recipe)) {
        await this.router.navigateByUrl('/my-recipes');
      }
    } finally {
      this.deleting.set(false);
    }
  }
}
