import { Location } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { provideFakeAuth } from '../../../testing/auth';
import {
  FakeMyRecipes,
  fakeMyRecipes,
  myRecipe,
  provideFakeMyRecipes,
} from '../../../testing/my-recipes';
import { I18nService } from '../../core/i18n/i18n.service';
import MyRecipePage from './my-recipe';

@Component({ template: 'list' })
class List {}

async function settle(harness: RouterTestingHarness): Promise<void> {
  harness.fixture.detectChanges();
  await new Promise((resolve) => setTimeout(resolve));
  await harness.fixture.whenStable();
  harness.fixture.detectChanges();
}

describe('MyRecipePage', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => sessionStorage.clear());

  let api: FakeMyRecipes;

  async function open(id: string) {
    api = fakeMyRecipes([
      myRecipe('7', 'Pancakes', {
        ingredients: [
          { name: 'Flour', measure: '200g' },
          { name: 'Milk', measure: null },
        ],
        steps: ['Whisk.', 'Fry.'],
      }),
    ]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: 'my-recipes/:id', component: MyRecipePage },
            { path: 'my-recipes', component: List },
          ],
          withComponentInputBinding(),
        ),
        provideFakeAuth({ sub: 'auth0|ana' }),
        provideFakeMyRecipes(api),
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/my-recipes/${id}`);
    await settle(harness);
    return harness;
  }

  afterEach(() =>
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((el) => (el.innerHTML = '')),
  );

  it('shows the recipe as typed, with an edit link', async () => {
    const harness = await open('7');
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')?.textContent).toContain('Pancakes');
    expect(el.querySelectorAll('.ingredient').length).toBe(2);
    expect(el.querySelectorAll('.step').length).toBe(2);
    expect(el.querySelector('a[href="/my-recipes/7/edit"]')).not.toBeNull();
  });

  it('says when the recipe is not there', async () => {
    const harness = await open('missing');
    expect(harness.routeNativeElement!.textContent).toContain(
      'Recipe not found',
    );
  });

  it('goes back to the list after a confirmed delete', async () => {
    const harness = await open('7');
    const remove = Array.from(
      harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('button'),
    ).find((b) => b.textContent?.includes('Delete'))!;
    remove.click();
    await settle(harness);
    Array.from(
      document.querySelectorAll<HTMLButtonElement>('zk-confirm-dialog button'),
    )
      .find((b) => b.textContent?.trim() === 'Delete')!
      .click();
    await settle(harness);
    await settle(harness);
    expect(api.delete).toHaveBeenCalledWith('7');
    expect(TestBed.inject(Location).path()).toBe('/my-recipes');
  });
});
