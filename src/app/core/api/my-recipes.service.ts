import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { MyRecipe, MyRecipeWithId } from '../models/recipe';

/** The user's own recipes in food-api. Endpoints are unchanged from the old app. */
@Injectable({ providedIn: 'root' })
export class MyRecipesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.myRecipesBaseUrl}/my-recipes`;

  getAll(): Observable<MyRecipeWithId[]> {
    return this.http.get<MyRecipeWithId[]>(this.baseUrl);
  }

  getById(id: string): Observable<MyRecipeWithId> {
    return this.http.get<MyRecipeWithId>(
      `${this.baseUrl}/${encodeURIComponent(id)}`,
    );
  }

  create(recipe: MyRecipe): Observable<MyRecipeWithId> {
    return this.http.post<MyRecipeWithId>(`${this.baseUrl}/add`, recipe);
  }

  update(id: string, recipe: MyRecipe): Observable<MyRecipeWithId> {
    return this.http.put<MyRecipeWithId>(
      `${this.baseUrl}/${encodeURIComponent(id)}/update`,
      {
        ...recipe,
        id,
      },
    );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/${encodeURIComponent(id)}/delete`,
    );
  }
}
