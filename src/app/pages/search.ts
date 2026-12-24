import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { map } from 'rxjs';

import { CUISINES, canonicalArea } from '../core/api/areas';
import { MealDbService } from '../core/api/meal-db.service';
import {
  RecipeSearchService,
  type SearchQuery,
} from '../core/api/recipe-search';
import { I18nService } from '../core/i18n/i18n.service';
import { Button } from '../ui/button';
import { Chip } from '../ui/chip';
import { Input } from '../ui/field';
import { RecipeCard } from '../ui/recipe-card';
import { SearchField } from '../ui/search-field';
import { Skeleton } from '../ui/skeleton';
import { EmptyState, ErrorState } from '../ui/states';

export const PAGE_SIZE = 24;
const TYPE_DELAY_MS = 300;
const SUGGESTED_CATEGORIES = [
  'Chicken',
  'Pasta',
  'Seafood',
  'Vegetarian',
  'Dessert',
];

/** How many results were shown per search, so Back returns to the same spot. */
const shownBySearch = new Map<string, number>();

@Component({
  selector: 'zk-search-page',
  imports: [
    Button,
    Chip,
    Input,
    RecipeCard,
    SearchField,
    Skeleton,
    EmptyState,
    ErrorState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './search.html',
  styleUrl: './search.scss',
})
export default class SearchPage {
  private readonly router = inject(Router);
  private readonly mealDb = inject(MealDbService);
  private readonly search = inject(RecipeSearchService);
  protected readonly i18n = inject(I18nService);

  // Query parameters, bound by the router.
  readonly q = input<string>();
  readonly category = input<string>();
  readonly area = input<string>();

  protected readonly query = computed<SearchQuery>(() =>
    this.search.normalize({
      q: this.q() ?? '',
      category: this.category() ?? null,
      area: canonicalArea(this.area()),
    }),
  );
  private readonly queryKey = computed(() => JSON.stringify(this.query()));

  /** What is in the box; follows the URL, but typing changes it first. */
  protected readonly text = linkedSignal(() => this.q() ?? '');
  private typingTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly results = rxResource({
    params: () => this.query(),
    stream: ({ params }) =>
      this.search.run(params).pipe(map((result) => result.hits)),
  });

  protected readonly categories = rxResource({
    stream: () =>
      this.mealDb.categories().pipe(map((cs) => cs.map((c) => c.strCategory))),
  });

  /** Cuisines that have recipes, sorted by their name in the current language. */
  protected readonly areas = computed(() => {
    const collator = new Intl.Collator(this.i18n.language());
    return CUISINES.map((key) => ({
      key,
      label: this.i18n.term('areas', key),
    })).sort((a, b) => collator.compare(a.label, b.label));
  });

  protected readonly shown = linkedSignal(
    () => shownBySearch.get(this.queryKey()) ?? PAGE_SIZE,
  );

  protected readonly hits = computed(() =>
    this.results.hasValue() ? this.results.value() : [],
  );
  protected readonly visible = computed(() =>
    this.hits()
      .slice(0, this.shown())
      .map((hit) => ({
        name: hit.name,
        image: hit.image,
        meta: this.search.meta(hit),
        link: ['/recipes', hit.id],
        lang: 'en',
      })),
  );
  protected readonly hasFilters = computed(() => {
    const { q, category, area } = this.query();
    return Boolean(q || category || area);
  });
  protected readonly heading = computed(() => {
    const { q, category, area } = this.query();
    if (q || (category && area)) {
      return this.i18n.t('search.results');
    }
    if (category) {
      return this.i18n.term('categories', category);
    }
    if (area) {
      return this.i18n.term('areas', area);
    }
    return this.i18n.t('discover.popular');
  });
  protected readonly suggested = SUGGESTED_CATEGORIES;
  protected readonly skeletons = Array.from({ length: 8 }, (_, i) => i);

  private readonly field = viewChild.required(SearchField);

  constructor() {
    effect(() => {
      const key = this.queryKey();
      const shown = this.shown();
      untracked(() => shownBySearch.set(key, shown));
    });

    const focus =
      this.router.currentNavigation()?.extras.state?.['focusSearch'] ??
      history.state?.['focusSearch'];
    if (focus || !this.hasFilters()) {
      afterNextRender(() => this.field().focus());
    }
  }

  protected onType(text: string): void {
    this.text.set(text);
    clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(
      () => this.update({ q: text.trim() || null }),
      TYPE_DELAY_MS,
    );
  }

  protected onSubmit(text: string): void {
    clearTimeout(this.typingTimer);
    this.update({ q: text.trim() || null });
  }

  protected pickCategory(category: string | null): void {
    this.update({
      category: this.query().category === category ? null : category,
    });
  }

  protected pickArea(event: Event): void {
    this.update({ area: (event.target as HTMLSelectElement).value || null });
  }

  protected clearFilters(): void {
    this.text.set('');
    this.update({ q: null, category: null, area: null });
    this.field().focus();
  }

  protected showMore(): void {
    this.shown.update((n) => n + PAGE_SIZE);
  }

  private update(
    changes: Partial<Record<keyof SearchQuery, string | null>>,
  ): void {
    // A typed category or cuisine name moves into its filter.
    const current = this.query();
    const next = this.search.normalize({
      q: changes.q !== undefined ? (changes.q ?? '') : this.text().trim(),
      category:
        changes.category !== undefined ? changes.category : current.category,
      area: changes.area !== undefined ? changes.area : current.area,
    });
    if (next.q === '' && (changes.q ?? '') !== '') {
      this.text.set('');
    }
    this.router.navigate([], {
      queryParams: {
        q: next.q || null,
        category: next.category,
        area: next.area,
      },
      replaceUrl: changes.q !== undefined,
    });
  }
}
