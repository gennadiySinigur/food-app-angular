import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { extractIngredients } from '../../core/api/ingredients';
import { MealDbService } from '../../core/api/meal-db.service';
import { splitSteps } from '../../core/api/steps';
import { I18nService } from '../../core/i18n/i18n.service';
import { pageTitle } from '../../core/i18n/title-strategy';
import { Button } from '../../ui/button';
import { Skeleton } from '../../ui/skeleton';
import { EmptyState, ErrorState } from '../../ui/states';
import { CookMode } from './cook-mode';

/** Cooking mode for a TheMealDB recipe. */
@Component({
  selector: 'zk-meal-cook-page',
  imports: [RouterLink, Button, Skeleton, EmptyState, ErrorState, CookMode],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (recipe.error()) {
      <div class="zk-container state">
        <zk-error-state (retry)="recipe.reload()" />
      </div>
    } @else if (meal(); as meal) {
      <zk-cook-mode
        [heading]="meal.strMeal"
        lang="en"
        [ingredients]="ingredients()"
        [steps]="steps()"
        [checksKey]="'meal:' + id()"
        [backLink]="['/recipes', id()]"
        [start]="step()"
      />
    } @else if (recipe.isLoading()) {
      <div class="zk-container state" aria-busy="true">
        <zk-skeleton width="40%" height="1.2em" />
        <zk-skeleton width="90%" height="6em" />
      </div>
    } @else {
      <div class="zk-container state">
        <zk-empty-state
          [level]="1"
          [heading]="i18n.t('recipe.notFoundTitle')"
          [text]="i18n.t('recipe.notFoundText')"
        >
          <a routerLink="/" zkButton="primary">{{
            i18n.t('notFound.action')
          }}</a>
        </zk-empty-state>
      </div>
    }
  `,
  styleUrl: './cook-page.scss',
})
export default class MealCookPage {
  private readonly mealDb = inject(MealDbService);
  protected readonly i18n = inject(I18nService);

  /** Route parameter. */
  readonly id = input.required<string>();
  /** `?step=` query parameter. */
  readonly step = input<string>();

  protected readonly recipe = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.mealDb.details(params),
  });
  protected readonly meal = computed(() =>
    this.recipe.hasValue() ? this.recipe.value() : null,
  );
  /** The tab says which recipe is being cooked. */
  private readonly tabTitle = pageTitle(() => {
    const name = this.meal()?.strMeal;
    return name ? `${this.i18n.t('cook.title')}: ${name}` : null;
  });
  protected readonly ingredients = computed(() => {
    const meal = this.meal();
    return meal ? extractIngredients(meal) : [];
  });
  protected readonly steps = computed(() =>
    splitSteps(this.meal()?.strInstructions),
  );
}
