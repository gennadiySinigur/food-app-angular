import { HttpClient } from '@angular/common/http';
import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Observable, from, map, of, shareReplay, switchMap } from 'rxjs';

import { environment } from '../../../environments/environment';
import type {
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
  private readonly document = inject(DOCUMENT);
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

  /**
   * A random recipe. Not cached: every call is a new idea. The first call
   * uses the request index.html started before the app loaded, if any.
   */
  random(): Observable<MealDetails | null> {
    const ask = () =>
      this.http.get<MealDetailsResponse>(`${this.baseUrl}/random.php`);
    const early = this.takeEarlyIdea();
    // If the early request failed, ask again the usual way.
    const response$ = early
      ? from(early).pipe(switchMap((res) => (res ? of(res) : ask())))
      : ask();
    return response$.pipe(map((res) => res.meals?.[0] ?? null));
  }

  private takeEarlyIdea(): Promise<MealDetailsResponse | null> | null {
    const view = this.document.defaultView as
      (Window & { __zkFirstIdea?: Promise<MealDetailsResponse | null> }) | null;
    const early = view?.__zkFirstIdea ?? null;
    if (view) {
      delete view.__zkFirstIdea;
    }
    return early;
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
