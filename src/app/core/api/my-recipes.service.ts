import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, expand, reduce } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { MyRecipe, RecipeInput, RecipeSummary } from '../models/recipe';
import { hasStatus } from './api-error';
import { retryWhileWaking } from './waking-retry';

/** A part of the list: food-api sends a limited number of recipes at a time. */
interface RecipeList {
  items: RecipeSummary[];
  /** Asks for the recipes after these; null when there are no more. */
  nextCursor: string | null;
}

/**
 * The signed-in user's own recipes in food-api. The Auth0 interceptor adds the
 * access token; the API only ever returns the caller's recipes.
 *
 * A request cut off while the server wakes up is repeated when that is safe:
 * reads, a create with its key, an update (it replaces the whole recipe with
 * the same content) and a delete (a repeat answers 404, which means gone).
 *
 * `version` is the version of the recipe that the change was made from;
 * food-api refuses a change without it. When the stored recipe has moved on
 * since, food-api changes nothing and answers 409 (see `editedElsewhere`). A
 * repeat of a save that did arrive is no conflict: food-api sees that it
 * already holds that content.
 */
@Injectable({ providedIn: 'root' })
export class MyRecipesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.myRecipesBaseUrl}/v1/my-recipes`;

  /**
   * Newest first, without ingredients and steps. Always the whole list, however
   * many parts it takes: the page searches in it, and a missing recipe would
   * look deleted. If one part fails, so does the list.
   */
  list(): Observable<RecipeSummary[]> {
    return this.listPart().pipe(
      expand(({ nextCursor }) =>
        nextCursor ? this.listPart(nextCursor) : EMPTY,
      ),
      reduce<RecipeList, RecipeSummary[]>(
        (all, { items }) => [...all, ...items],
        [],
      ),
    );
  }

  private listPart(cursor?: string): Observable<RecipeList> {
    return this.http
      .get<RecipeList>(this.baseUrl, { params: cursor ? { cursor } : {} })
      .pipe(retryWhileWaking());
  }

  get(id: string): Observable<MyRecipe> {
    return this.http.get<MyRecipe>(this.url(id)).pipe(retryWhileWaking());
  }

  /**
   * `requestKey` makes a retry safe: food-api returns the recipe it already
   * created for that key instead of making a copy. If the recipe in the form
   * has changed since, a retry updates that recipe, and `version` guards it
   * like any other edit; 0 is the version of a recipe nobody has edited yet.
   */
  create(
    recipe: RecipeInput,
    requestKey?: string,
    version = 0,
  ): Observable<MyRecipe> {
    const request = this.http.post<MyRecipe>(
      this.baseUrl,
      { ...recipe, version },
      { headers: requestKey ? { 'Idempotency-Key': requestKey } : {} },
    );
    return requestKey ? request.pipe(retryWhileWaking()) : request;
  }

  update(
    id: string,
    recipe: RecipeInput,
    version: number,
  ): Observable<MyRecipe> {
    return this.http
      .put<MyRecipe>(this.url(id), { ...recipe, version })
      .pipe(retryWhileWaking());
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(this.url(id)).pipe(retryWhileWaking());
  }

  private url(id: string): string {
    return `${this.baseUrl}/${encodeURIComponent(id)}`;
  }
}

/** The recipe as it is stored now, if a save was refused because it has changed. */
export function editedElsewhere(error: unknown): MyRecipe | null {
  if (!hasStatus(error, 409, 'recipe_changed')) {
    return null;
  }
  const body = error.error as { current?: MyRecipe } | null;
  return body?.current?.id ? body.current : null;
}
