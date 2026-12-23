import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';

import { environment } from '../../../environments/environment';
import type {
  MealAreasResponse,
  MealCategory,
  MealCategoriesResponse,
  MealDetails,
  MealDetailsResponse,
  MealList,
  MealSummary,
} from '../models/meal-db';

/** Read-only access to TheMealDB, with in-memory caching of repeat requests. */
@Injectable({ providedIn: 'root' })
export class MealDbService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.mealDbBaseUrl;
  private readonly cache = new Map<string, Observable<unknown>>();

  categories(): Observable<MealCategory[]> {
    return this.cached('categories', () =>
      this.http
        .get<MealCategoriesResponse>(`${this.baseUrl}/categories.php`)
        .pipe(map((res) => res.categories ?? [])),
    );
  }

  byCategory(category: string): Observable<MealSummary[]> {
    return this.cached(`c:${category}`, () =>
      this.http
        .get<MealList>(`${this.baseUrl}/filter.php`, {
          params: { c: category },
        })
        .pipe(map((res) => res.meals ?? [])),
    );
  }

  areas(): Observable<string[]> {
    return this.cached('areas', () =>
      this.http
        .get<MealAreasResponse>(`${this.baseUrl}/list.php`, {
          params: { a: 'list' },
        })
        .pipe(
          map((res) =>
            (res.meals ?? [])
              .map((m) => m.strArea)
              .filter((a) => a && a !== 'Unknown'),
          ),
        ),
    );
  }

  byArea(area: string): Observable<MealSummary[]> {
    return this.cached(`a:${area}`, () =>
      this.http
        .get<MealList>(`${this.baseUrl}/filter.php`, { params: { a: area } })
        .pipe(map((res) => res.meals ?? [])),
    );
  }

  /** Search by recipe name (English only). An empty name returns a general selection. */
  search(name: string): Observable<MealDetails[]> {
    const q = name.trim().toLowerCase();
    return this.cached(`s:${q}`, () =>
      this.http
        .get<MealDetailsResponse>(`${this.baseUrl}/search.php`, {
          params: { s: q },
        })
        .pipe(map((res) => res.meals ?? [])),
    );
  }

  /** A random recipe. Not cached: every call is a new idea. */
  random(): Observable<MealDetails | null> {
    return this.http
      .get<MealDetailsResponse>(`${this.baseUrl}/random.php`)
      .pipe(map((res) => res.meals?.[0] ?? null));
  }

  details(id: string): Observable<MealDetails | null> {
    return this.cached(`i:${id}`, () =>
      this.http
        .get<MealDetailsResponse>(`${this.baseUrl}/lookup.php`, {
          params: { i: id },
        })
        .pipe(map((res) => res.meals?.[0] ?? null)),
    );
  }

  private cached<T>(key: string, create: () => Observable<T>): Observable<T> {
    let request = this.cache.get(key) as Observable<T> | undefined;
    if (!request) {
      request = create().pipe(shareReplay({ bufferSize: 1, refCount: false }));
      this.cache.set(key, request);
      // Do not keep failed requests: the next call tries again.
      request.subscribe({ error: () => this.cache.delete(key) });
    }
    return request;
  }
}
