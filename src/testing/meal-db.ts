import { Provider } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';

import { MealDbService } from '../app/core/api/meal-db.service';
import type { MealDetails, MealSummary } from '../app/core/models/meal-db';

export function meal(
  id: string,
  name: string,
  extra: Partial<MealDetails> = {},
): MealDetails {
  return {
    idMeal: id,
    strMeal: name,
    strMealThumb: `https://example.test/${id}.jpg`,
    strCategory: 'Beef',
    strArea: 'British',
    strInstructions: 'Cook it.',
    strDrinkAlternate: null,
    strTags: null,
    strYoutube: null,
    strSource: null,
    strImageSource: null,
    strCreativeCommonsConfirmed: null,
    dateModified: null,
    ...extra,
  };
}

export function summary(id: string, name: string): MealSummary {
  return {
    idMeal: id,
    strMeal: name,
    strMealThumb: `https://example.test/${id}.jpg`,
  };
}

export interface FakeMealDbData {
  search?: Record<string, MealDetails[]>;
  byCategory?: Record<string, MealSummary[]>;
  byArea?: Record<string, MealSummary[]>;
  details?: Record<string, MealDetails | null>;
  fail?: boolean;
}

/** An in-memory MealDbService for unit tests. */
export function provideFakeMealDb(data: FakeMealDbData = {}): Provider {
  const respond = <T>(value: T): Observable<T> =>
    data.fail ? throwError(() => new Error('offline')) : of(value);
  const fake: Partial<MealDbService> = {
    categories: () =>
      respond(
        ['Beef', 'Chicken', 'Dessert'].map((c, i) => ({
          idCategory: String(i),
          strCategory: c,
          strCategoryThumb: '',
          strCategoryDescription: '',
        })),
      ),
    areas: () => respond(['British', 'Italian']),
    search: (q: string) => respond(data.search?.[q.trim().toLowerCase()] ?? []),
    byCategory: (c: string) => respond(data.byCategory?.[c] ?? []),
    byArea: (a: string) => respond(data.byArea?.[a] ?? []),
    details: (id: string) => respond(data.details?.[id] ?? null),
    random: () => respond(meal('1', 'Random pie')),
  };
  return { provide: MealDbService, useValue: fake };
}
