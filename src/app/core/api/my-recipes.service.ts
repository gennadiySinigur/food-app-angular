import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { MyRecipe, RecipeInput } from '../models/recipe';

/**
 * The signed-in user's own recipes in food-api. The Auth0 interceptor adds the
 * access token; the API only ever returns the caller's recipes.
 */
@Injectable({ providedIn: 'root' })
export class MyRecipesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.myRecipesBaseUrl}/my-recipes`;

  list(): Observable<MyRecipe[]> {
    return this.http.get<MyRecipe[]>(this.baseUrl);
  }

  get(id: string): Observable<MyRecipe> {
    return this.http.get<MyRecipe>(this.url(id));
  }

  /**
   * `requestKey` makes a retry safe: food-api returns the recipe it already
   * created for that key instead of making a copy.
   */
  create(recipe: RecipeInput, requestKey?: string): Observable<MyRecipe> {
    return this.http.post<MyRecipe>(this.baseUrl, recipe, {
      headers: requestKey ? { 'Idempotency-Key': requestKey } : {},
    });
  }

  update(id: string, recipe: RecipeInput): Observable<MyRecipe> {
    return this.http.put<MyRecipe>(this.url(id), recipe);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(this.url(id));
  }

  private url(id: string): string {
    return `${this.baseUrl}/${encodeURIComponent(id)}`;
  }
}
