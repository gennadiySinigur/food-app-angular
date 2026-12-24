import { Location, NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';

import { extractIngredients } from '../core/api/ingredients';
import { MealDbService } from '../core/api/meal-db.service';
import { RecipeSearchService } from '../core/api/recipe-search';
import { splitSteps } from '../core/api/steps';
import { IngredientChecks } from '../core/cooking/ingredient-checks';
import { I18nService } from '../core/i18n/i18n.service';
import { pageTitle } from '../core/i18n/title-strategy';
import { Button } from '../ui/button';
import { Icon } from '../ui/icon';
import { Skeleton } from '../ui/skeleton';
import { EmptyState, ErrorState } from '../ui/states';

/** Only http(s) links leave the app; anything else from the API is dropped. */
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

@Component({
  selector: 'zk-recipe-page',
  imports: [
    NgOptimizedImage,
    RouterLink,
    Button,
    Icon,
    Skeleton,
    EmptyState,
    ErrorState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recipe.html',
  styleUrl: './recipe.scss',
})
export default class RecipePage {
  private readonly mealDb = inject(MealDbService);
  private readonly search = inject(RecipeSearchService);
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly checks = inject(IngredientChecks);
  protected readonly i18n = inject(I18nService);

  /** Route parameter. */
  readonly id = input.required<string>();

  protected readonly recipe = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.mealDb.details(params),
  });

  protected readonly meal = computed(() =>
    this.recipe.hasValue() ? this.recipe.value() : null,
  );
  /** The tab shows the recipe's name. */
  private readonly tabTitle = pageTitle(() => this.meal()?.strMeal);
  protected readonly ingredients = computed(() => {
    const meal = this.meal();
    return meal ? extractIngredients(meal) : [];
  });
  protected readonly steps = computed(() =>
    splitSteps(this.meal()?.strInstructions),
  );
  protected readonly meta = computed(() => {
    const meal = this.meal();
    return meal
      ? this.search.meta({ category: meal.strCategory, area: meal.strArea })
      : '';
  });
  protected readonly youtube = computed(() =>
    safeExternalUrl(this.meal()?.strYoutube),
  );
  protected readonly source = computed(() =>
    safeExternalUrl(this.meal()?.strSource),
  );

  /** Ticked ingredients; cleared when another recipe opens. */
  /** Ticks are shared with cooking mode. */
  protected readonly checked = computed(() =>
    this.checks.checked('meal:' + this.id()),
  );
  protected readonly progress = computed(() => {
    const total = this.ingredients().length;
    const done = this.checked().size;
    return done
      ? this.i18n.plural('count.ready', total, { done })
      : this.i18n.plural('count.ingredients', total);
  });

  protected toggle(index: number): void {
    this.checks.toggle('meal:' + this.id(), index);
  }

  /** Back keeps the list where it was when we came from inside the app. */
  protected back(event: Event): void {
    if (this.router.lastSuccessfulNavigation()?.previousNavigation) {
      event.preventDefault();
      this.location.back();
    }
  }
}
