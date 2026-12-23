import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { provideFakeAuth } from '../testing/auth';
import { provideFakeMealDb } from '../testing/meal-db';
import { routes } from './app.routes';

describe('routes', () => {
  async function landOn(url: string): Promise<string> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideFakeMealDb(),
        provideFakeAuth(),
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
  ])('sends %s to %s', async (from, to) => {
    expect(await landOn(from)).toBe(to);
  });

  it('shows 404 for unknown addresses', async () => {
    expect(await landOn('/nope')).toBe('/nope');
  });
});
