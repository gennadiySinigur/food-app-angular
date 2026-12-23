import { NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';

import { MealDbService } from '../core/api/meal-db.service';
import { RecipeSearchService, hitFromDetails } from '../core/api/recipe-search';
import { I18nService } from '../core/i18n/i18n.service';
import { LanguageSwitcher } from '../layout/language-switcher';
import { ThemeSwitcher } from '../layout/theme-switcher';
import { ProfileMenu } from '../layout/profile-menu';
import { Button } from '../ui/button';
import { Icon } from '../ui/icon';
import { RecipeCard } from '../ui/recipe-card';
import { SearchField } from '../ui/search-field';
import { Skeleton } from '../ui/skeleton';
import { ErrorState } from '../ui/states';

const GRID_SIZE = 12;

@Component({
  selector: 'zk-discover-page',
  imports: [
    NgOptimizedImage,
    RouterLink,
    Button,
    Icon,
    RecipeCard,
    SearchField,
    Skeleton,
    ErrorState,
    LanguageSwitcher,
    ThemeSwitcher,
    ProfileMenu,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './discover.html',
  styleUrl: './discover.scss',
})
export default class DiscoverPage {
  private readonly router = inject(Router);
  private readonly mealDb = inject(MealDbService);
  private readonly search = inject(RecipeSearchService);
  protected readonly i18n = inject(I18nService);

  protected readonly query = signal('');
  private readonly ideaRequest = signal(0);
  protected readonly skeletons = Array.from({ length: 8 }, (_, i) => i);

  protected readonly idea = rxResource({
    params: () => this.ideaRequest(),
    stream: () =>
      this.mealDb
        .random()
        .pipe(map((meal) => (meal ? hitFromDetails(meal) : null))),
  });

  protected readonly categories = rxResource({
    stream: () =>
      this.mealDb.categories().pipe(map((cs) => cs.map((c) => c.strCategory))),
  });

  protected readonly popular = rxResource({
    stream: () =>
      this.search.popular().pipe(map((hits) => hits.slice(0, GRID_SIZE))),
  });

  protected readonly popularCards = computed(() =>
    (this.popular.hasValue() ? this.popular.value() : []).map((hit) => ({
      name: hit.name,
      image: hit.image,
      meta: this.search.meta(hit),
      link: ['/recipes', hit.id],
      lang: 'en',
    })),
  );

  protected ideaMeta(hit: {
    category: string | null;
    area: string | null;
  }): string {
    return this.search.meta(hit);
  }

  protected anotherIdea(): void {
    this.ideaRequest.update((n) => n + 1);
  }

  /** Typing on Discover moves to Search, which searches as you type. */
  protected onType(text: string): void {
    this.query.set(text);
    if (text.trim()) {
      this.goToSearch(text);
    }
  }

  protected goToSearch(text: string): void {
    this.router.navigate(['/search'], {
      queryParams: { q: text.trim() || null },
      state: { focusSearch: true },
    });
  }
}
