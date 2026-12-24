import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { MyRecipesService } from '../../core/api/my-recipes.service';
import { slowStart } from '../../core/api/slow-start';
import { I18nService } from '../../core/i18n/i18n.service';
import { pageTitle } from '../../core/i18n/title-strategy';
import { Button } from '../../ui/button';
import { Skeleton } from '../../ui/skeleton';
import { EmptyState } from '../../ui/states';
import { LoadError } from '../my-recipes/load-error';
import { CookMode } from './cook-mode';

/** Cooking mode for one of the user's own recipes. */
@Component({
  selector: 'zk-my-cook-page',
  imports: [RouterLink, Button, Skeleton, EmptyState, LoadError, CookMode],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (notFound()) {
      <div class="zk-container state">
        <zk-empty-state
          [level]="1"
          [heading]="i18n.t('myRecipes.notFoundTitle')"
          [text]="i18n.t('myRecipes.notFoundText')"
        >
          <a routerLink="/my-recipes" zkButton="primary">{{
            i18n.t('myRecipes.back')
          }}</a>
        </zk-empty-state>
      </div>
    } @else if (recipe.error()) {
      <div class="zk-container state">
        <zk-load-error [error]="recipe.error()" (retry)="recipe.reload()" />
      </div>
    } @else if (data(); as r) {
      <zk-cook-mode
        [heading]="r.title"
        [ingredients]="r.ingredients"
        [steps]="r.steps"
        [checksKey]="'mine:' + id()"
        [backLink]="['/my-recipes', id()]"
        [start]="step()"
      />
    } @else {
      <div class="zk-container state" aria-busy="true">
        <zk-skeleton width="40%" height="1.2em" />
        <zk-skeleton width="90%" height="6em" />
        @if (slow()) {
          <p class="waking" role="status">{{ i18n.t('myRecipes.waking') }}</p>
        }
      </div>
    }
  `,
  styleUrl: './cook-page.scss',
})
export default class MyCookPage {
  private readonly api = inject(MyRecipesService);
  protected readonly i18n = inject(I18nService);

  /** Route parameter. */
  readonly id = input.required<string>();
  /** `?step=` query parameter. */
  readonly step = input<string>();

  protected readonly recipe = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.get(params),
  });
  protected readonly slow = slowStart(this.recipe.isLoading);
  protected readonly data = computed(() =>
    this.recipe.hasValue() ? this.recipe.value() : null,
  );
  /** The tab says which recipe is being cooked. */
  private readonly tabTitle = pageTitle(() => {
    const name = this.data()?.title;
    return name ? `${this.i18n.t('cook.title')}: ${name}` : null;
  });
  protected readonly notFound = computed(() => {
    const error = this.recipe.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });
}
