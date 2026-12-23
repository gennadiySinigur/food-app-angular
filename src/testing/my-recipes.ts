import { HttpErrorResponse } from '@angular/common/http';
import { Provider } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';

import { MyRecipesService } from '../app/core/api/my-recipes.service';
import type { MyRecipe, RecipeInput } from '../app/core/models/recipe';

export function myRecipe(
  id: string,
  title: string,
  extra: Partial<MyRecipe> = {},
): MyRecipe {
  return {
    id,
    title,
    category: 'Pasta',
    imageAddress: null,
    ingredients: [{ name: 'Flour', measure: '200g' }],
    steps: ['Mix everything.'],
    ...extra,
  };
}

export interface FakeMyRecipes {
  service: MyRecipesService;
  store: MyRecipe[];
  list: ReturnType<typeof vi.fn>;
  get: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
}

const notFound = () =>
  throwError(
    () => new HttpErrorResponse({ status: 404, statusText: 'Not Found' }),
  );

/** An in-memory food-api for unit tests. Every method is a spy. */
export function fakeMyRecipes(initial: MyRecipe[] = []): FakeMyRecipes {
  const store = [...initial];
  let next = 100;
  const fake = {
    store,
    list: vi.fn((): Observable<MyRecipe[]> => of([...store])),
    get: vi.fn((id: string): Observable<MyRecipe> => {
      const found = store.find((r) => r.id === id);
      return found ? of(found) : notFound();
    }),
    create: vi.fn((input: RecipeInput): Observable<MyRecipe> => {
      const created = { ...input, id: String(next++) };
      store.push(created);
      return of(created);
    }),
    update: vi.fn((id: string, input: RecipeInput): Observable<MyRecipe> => {
      const index = store.findIndex((r) => r.id === id);
      if (index < 0) {
        return notFound();
      }
      store[index] = { ...input, id };
      return of(store[index]);
    }),
    delete: vi.fn((id: string): Observable<void> => {
      const index = store.findIndex((r) => r.id === id);
      if (index < 0) {
        return notFound();
      }
      store.splice(index, 1);
      return of(undefined);
    }),
  };
  return { ...fake, service: fake as unknown as MyRecipesService };
}

export function provideFakeMyRecipes(fake: FakeMyRecipes): Provider {
  return { provide: MyRecipesService, useValue: fake.service };
}
