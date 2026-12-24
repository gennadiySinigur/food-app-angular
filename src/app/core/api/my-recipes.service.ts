import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { MyRecipe, RecipeInput } from '../models/recipe';
import { retryWhileWaking } from './waking-retry';

/**
 * The signed-in user's own recipes in food-api. The Auth0 interceptor adds the
 * access token; the API only ever returns the caller's recipes.
 *
 * A request cut off while the server wakes up is repeated when that is safe:
 * reads, a create with its key, an update (it replaces the whole recipe with
 * the same content) and a delete (a repeat answers 404, which means gone).
 */
@Injectable({ providedIn: 'root' })
export class MyRecipesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.myRecipesBaseUrl}/my-recipes`;

  list(): Observable<MyRecipe[]> {
    return this.http.get<MyRecipe[]>(this.baseUrl).pipe(retryWhileWaking());
  }

  get(id: string): Observable<MyRecipe> {
    return this.http.get<MyRecipe>(this.url(id)).pipe(retryWhileWaking());
  }

  /**
   * `requestKey` makes a retry safe: food-api returns the recipe it already
   * created for that key instead of making a copy.
   */
  create(recipe: RecipeInput, requestKey?: string): Observable<MyRecipe> {
    const request = this.http.post<MyRecipe>(this.baseUrl, recipe, {
      headers: requestKey ? { 'Idempotency-Key': requestKey } : {},
    });
    return requestKey ? request.pipe(retryWhileWaking()) : request;
  }

  update(id: string, recipe: RecipeInput): Observable<MyRecipe> {
    return this.http
      .put<MyRecipe>(this.url(id), recipe)
      .pipe(retryWhileWaking());
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(this.url(id)).pipe(retryWhileWaking());
  }

  private url(id: string): string {
    return `${this.baseUrl}/${encodeURIComponent(id)}`;
  }
}
