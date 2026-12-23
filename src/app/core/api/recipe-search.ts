import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import { I18nService } from '../i18n/i18n.service';
import type { MealDetails, MealSummary } from '../models/meal-db';
import { canonicalArea } from './areas';
import { MealDbService } from './meal-db.service';

export interface SearchQuery {
  q: string;
  category: string | null;
  area: string | null;
}

export interface RecipeHit {
  id: string;
  name: string;
  image: string | null;
  category: string | null;
  area: string | null;
}

export interface SearchResult {
  /** The query after a typed category or cuisine name was turned into a filter. */
  query: SearchQuery;
  hits: RecipeHit[];
}

export function hitFromDetails(meal: MealDetails): RecipeHit {
  return {
    id: meal.idMeal,
    name: meal.strMeal,
    image: meal.strMealThumb || null,
    category: meal.strCategory || null,
    area: canonicalArea(meal.strArea),
  };
}

function hitFromSummary(
  meal: MealSummary,
  category: string | null,
  area: string | null,
): RecipeHit {
  return {
    id: meal.idMeal,
    name: meal.strMeal,
    image: meal.strMealThumb || null,
    category,
    area,
  };
}

/** Recipes in both lists, keeping the order of the first. Matched by idMeal. */
export function intersectById<T extends { idMeal: string }>(
  first: T[],
  second: T[],
): T[] {
  const ids = new Set(second.map((m) => m.idMeal));
  return first.filter((m) => ids.has(m.idMeal));
}

/**
 * Search over TheMealDB. Name search understands English only, so a query that
 * names a category or cuisine (in English, Romanian or Russian) becomes a filter.
 * Category and cuisine together: two filter requests, intersected by idMeal.
 */
@Injectable({ providedIn: 'root' })
export class RecipeSearchService {
  private readonly mealDb = inject(MealDbService);
  private readonly i18n = inject(I18nService);

  normalize(query: SearchQuery): SearchQuery {
    const q = query.q.trim();
    let { category, area } = query;
    if (q) {
      const asCategory = category ? null : this.i18n.findTerm('categories', q);
      const asArea = area || asCategory ? null : this.i18n.findTerm('areas', q);
      if (asCategory) {
        return { q: '', category: asCategory, area: canonicalArea(area) };
      }
      if (asArea) {
        return { q: '', category, area: asArea };
      }
    }
    return { q, category: category || null, area: canonicalArea(area) };
  }

  run(raw: SearchQuery): Observable<SearchResult> {
    const query = this.normalize(raw);
    const { q, category, area } = query;
    let hits$: Observable<RecipeHit[]>;

    if (q) {
      hits$ = this.mealDb
        .search(q)
        .pipe(
          map((meals) =>
            meals
              .filter(
                (m) =>
                  (!category || m.strCategory === category) &&
                  (!area || canonicalArea(m.strArea) === area),
              )
              .map(hitFromDetails),
          ),
        );
    } else if (category && area) {
      hits$ = forkJoin([
        this.mealDb.byCategory(category),
        this.mealDb.byArea(area),
      ]).pipe(
        map(([byCategory, byArea]) =>
          intersectById(byCategory, byArea).map((m) =>
            hitFromSummary(m, category, area),
          ),
        ),
      );
    } else if (category) {
      hits$ = this.mealDb
        .byCategory(category)
        .pipe(map((ms) => ms.map((m) => hitFromSummary(m, category, null))));
    } else if (area) {
      hits$ = this.mealDb
        .byArea(area)
        .pipe(map((ms) => ms.map((m) => hitFromSummary(m, null, area))));
    } else {
      hits$ = this.popular();
    }

    return hits$.pipe(map((hits) => ({ query, hits })));
  }

  /** A general selection for when nothing is filtered. */
  popular(): Observable<RecipeHit[]> {
    return this.mealDb
      .search('')
      .pipe(
        switchMap((meals) =>
          meals.length
            ? of(meals.map(hitFromDetails))
            : this.mealDb
                .byCategory('Chicken')
                .pipe(
                  map((ms) =>
                    ms.map((m) => hitFromSummary(m, 'Chicken', null)),
                  ),
                ),
        ),
      );
  }

  /** "Beef, British" in the current language. */
  meta(hit: Pick<RecipeHit, 'category' | 'area'>): string {
    return [
      hit.category && this.i18n.term('categories', hit.category),
      canonicalArea(hit.area) &&
        this.i18n.term('areas', canonicalArea(hit.area) as string),
    ]
      .filter(Boolean)
      .join(this.i18n.t('recipe.metaSeparator'));
  }
}
