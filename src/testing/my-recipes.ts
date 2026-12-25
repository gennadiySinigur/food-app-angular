import { HttpErrorResponse } from '@angular/common/http';
import { Provider } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';

import { MyRecipesService } from '../app/core/api/my-recipes.service';
import type {
  MyRecipe,
  RecipeInput,
  RecipeSummary,
} from '../app/core/models/recipe';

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
    version: 0,
    ...extra,
  };
}

/** What food-api sends of a recipe in the list. */
export function summary(recipe: MyRecipe): RecipeSummary {
  const { id, title, category, imageAddress } = recipe;
  return { id, title, category, imageAddress };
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

/** An error in food-api's format. */
export const problem = (status: number, code: string, extra: object = {}) =>
  new HttpErrorResponse({ status, error: { status, code, ...extra } });

const notFound = () => throwError(() => problem(404, 'recipe_not_found'));

const versionRequired = () =>
  throwError(() => problem(400, 'version_required'));

/** food-api's answer to a save made from a version that is no longer the stored one. */
const editedElsewhere = (current: MyRecipe) =>
  throwError(() => problem(409, 'recipe_changed', { current }));

/** An in-memory food-api for unit tests. Every method is a spy. */
export function fakeMyRecipes(initial: MyRecipe[] = []): FakeMyRecipes {
  const store = [...initial];
  const byKey = new Map<string, string>();
  let next = 100;
  /** Like food-api: a change needs a version, and the same content is no change. */
  const change = (id: string, input: RecipeInput, version?: number) => {
    const index = store.findIndex((r) => r.id === id);
    const stored = store[index];
    const { version: current, ...rest } = stored;
    if (version === undefined) {
      return versionRequired();
    }
    if (JSON.stringify({ ...rest, ...input }) === JSON.stringify(rest)) {
      return of(stored);
    }
    if (version !== current) {
      return editedElsewhere(stored);
    }
    store[index] = { ...input, id, version: current + 1 };
    return of(store[index]);
  };
  const fake = {
    store,
    list: vi.fn((): Observable<RecipeSummary[]> => of(store.map(summary))),
    get: vi.fn((id: string): Observable<MyRecipe> => {
      const found = store.find((r) => r.id === id);
      return found ? of(found) : notFound();
    }),
    create: vi.fn(
      (
        input: RecipeInput,
        key?: string,
        version?: number,
      ): Observable<MyRecipe> => {
        if (key && version === undefined) {
          return versionRequired();
        }
        const earlier = key && byKey.get(key);
        if (earlier && store.some((r) => r.id === earlier)) {
          return change(earlier, input, version);
        }
        const created = { ...input, id: String(next++), version: 0 };
        store.push(created);
        if (key) {
          byKey.set(key, created.id);
        }
        return of(created);
      },
    ),
    update: vi.fn((id: string, input: RecipeInput, version?: number) =>
      store.some((r) => r.id === id) ? change(id, input, version) : notFound(),
    ),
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
