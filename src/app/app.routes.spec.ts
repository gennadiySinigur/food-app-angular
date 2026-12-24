import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { provideFakeAuth } from '../testing/auth';
import { provideFakeMealDb } from '../testing/meal-db';
import {
  fakeMyRecipes,
  myRecipe,
  provideFakeMyRecipes,
} from '../testing/my-recipes';
import { routes } from './app.routes';

describe('routes', () => {
  async function landOn(url: string): Promise<string> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideFakeMealDb(),
        provideFakeAuth({ name: 'Ana' }),
        provideFakeMyRecipes(fakeMyRecipes([myRecipe('5', 'Soup')])),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return TestBed.inject(Location).path();
  }

  it.each([
    ['/categories', '/search'],
    ['/categories/Beef', '/search?category=Beef'],
    ['/categories/recipes/52874', '/recipes/52874'],
    ['/about', ''],
    ['/my-recipes/5/update', '/my-recipes/5/edit'],
  ])('sends %s to %s', async (from, to) => {
    expect(await landOn(from)).toBe(to);
  });

  it.each(['/recipes/52874/cook', '/my-recipes/5/cook'])(
    'opens cooking mode at %s',
    async (url) => {
      expect(await landOn(url)).toBe(url);
    },
  );

  it('shows 404 for unknown addresses', async () => {
    expect(await landOn('/nope')).toBe('/nope');
  });
});
