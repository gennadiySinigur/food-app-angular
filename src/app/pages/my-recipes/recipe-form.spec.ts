import { HttpErrorResponse } from '@angular/common/http';
import { Location } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  Router,
  provideRouter,
  withComponentInputBinding,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { throwError } from 'rxjs';

import { provideFakeMealDb } from '../../../testing/meal-db';
import {
  FakeMyRecipes,
  fakeMyRecipes,
  myRecipe,
  provideFakeMyRecipes,
} from '../../../testing/my-recipes';
import { I18nService } from '../../core/i18n/i18n.service';
import { confirmLeave } from './confirm-leave';
import RecipeFormPage, { toRecipeInput } from './recipe-form';

@Component({ template: 'saved page' })
class Landing {}

async function settle(harness: RouterTestingHarness): Promise<void> {
  harness.fixture.detectChanges();
  await new Promise((resolve) => setTimeout(resolve));
  await harness.fixture.whenStable();
  harness.fixture.detectChanges();
}

function type(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  el.value = value;
  el.dispatchEvent(new Event('input'));
}

describe('RecipeFormPage', () => {
  let api: FakeMyRecipes;

  async function open(url: string, recipes = [myRecipe('7', 'Pancakes')]) {
    api = fakeMyRecipes(recipes);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            {
              path: 'my-recipes/new',
              component: RecipeFormPage,
              canDeactivate: [confirmLeave],
            },
            {
              path: 'my-recipes/:id/edit',
              component: RecipeFormPage,
              canDeactivate: [confirmLeave],
            },
            { path: 'my-recipes/:id', component: Landing },
            { path: 'my-recipes', component: Landing },
          ],
          withComponentInputBinding(),
        ),
        provideFakeMealDb(),
        provideFakeMyRecipes(api),
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await settle(harness);
    return harness;
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    localStorage.clear();
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((el) => (el.innerHTML = ''));
  });

  const el = (harness: RouterTestingHarness) => harness.routeNativeElement!;
  const q = <T extends Element>(
    harness: RouterTestingHarness,
    selector: string,
  ) => el(harness).querySelector<T>(selector)!;
  const submit = async (harness: RouterTestingHarness) => {
    q<HTMLButtonElement>(harness, 'button[type="submit"]').click();
    await settle(harness);
  };

  it('shows every missing part and focuses the first one', async () => {
    const harness = await open('/my-recipes/new');
    await submit(harness);

    const text = el(harness).textContent!;
    expect(text).toContain('Give your recipe a name');
    expect(text).toContain('Add at least one ingredient');
    expect(text).toContain('Add at least one step');
    expect(document.activeElement?.id).toBe('recipe-title');
    expect(api.create).not.toHaveBeenCalled();
  });

  it('saves a new recipe without empty rows and opens it', async () => {
    const harness = await open('/my-recipes/new');
    type(q(harness, '#recipe-title'), '  Tomato soup ');
    type(q(harness, '.ing-name'), 'Tomatoes');
    type(q(harness, '.ing-measure'), '1 kg');
    // Enter adds an ingredient row and moves to it.
    q<HTMLInputElement>(harness, '.ing-name').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter' }),
    );
    await settle(harness);
    expect(el(harness).querySelectorAll('.ingredient-row').length).toBe(2);
    expect(document.activeElement).toBe(
      el(harness).querySelectorAll('.ing-name')[1],
    );

    type(q(harness, '.step-text'), 'Simmer for 20 minutes.');
    await settle(harness);
    await submit(harness);
    await settle(harness);

    expect(api.create).toHaveBeenCalledWith(
      {
        title: 'Tomato soup',
        category: null,
        imageAddress: null,
        ingredients: [{ name: 'Tomatoes', measure: '1 kg' }],
        steps: ['Simmer for 20 minutes.'],
      },
      expect.any(String),
    );
    expect(TestBed.inject(Location).path()).toBe('/my-recipes/100');
    expect(localStorage.getItem('zk.draft.new')).toBeNull();
    expect(localStorage.getItem('zk.createKey')).toBeNull();
  });

  // A save can time out while the waking server still creates the recipe.
  it('retries a failed create with the same key', async () => {
    const harness = await open('/my-recipes/new');
    api.create.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 504 })),
    );
    type(q(harness, '#recipe-title'), 'Tea');
    type(q(harness, '.ing-name'), 'Water');
    type(q(harness, '.step-text'), 'Boil the water.');
    await settle(harness);

    await submit(harness);
    await settle(harness);
    expect(TestBed.inject(Location).path()).toBe('/my-recipes/new');
    await submit(harness);
    await settle(harness);

    const keys = api.create.mock.calls.map((call) => call[1]);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
    expect(TestBed.inject(Location).path()).toBe('/my-recipes/100');
  });

  it('rejects a photo link that is not http or https', async () => {
    const harness = await open('/my-recipes/new');
    const photo = q<HTMLInputElement>(harness, '#recipe-photo');
    type(photo, 'ftp://example.com/x.jpg');
    photo.dispatchEvent(new Event('blur'));
    await settle(harness);
    expect(el(harness).textContent).toContain(
      'Use a link that starts with https://',
    );
  });

  it('keeps a draft and brings it back', async () => {
    let harness = await open('/my-recipes/new');
    type(q(harness, '#recipe-title'), 'Half-typed stew');
    await settle(harness);
    await new Promise((resolve) => setTimeout(resolve, 450));
    expect(localStorage.getItem('zk.draft.new')).toContain('Half-typed stew');

    TestBed.resetTestingModule();
    harness = await open('/my-recipes/new');
    expect(q<HTMLInputElement>(harness, '#recipe-title').value).toBe(
      'Half-typed stew',
    );
    expect(el(harness).textContent).toContain('changes you hadn’t saved');
  });

  it('asks before leaving with unsaved changes', async () => {
    const harness = await open('/my-recipes/new');
    type(q(harness, '#recipe-title'), 'Unsaved');
    await settle(harness);

    const nav = TestBed.inject(Router).navigateByUrl('/my-recipes');
    // The navigation waits on the dialog, so the app isn't stable until it closes.
    for (let i = 0; i < 3; i++) {
      harness.fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect(
      document.querySelector('zk-confirm-dialog h2')?.textContent,
    ).toContain('Leave without saving?');
    const stay = Array.from(
      document.querySelectorAll<HTMLButtonElement>('zk-confirm-dialog button'),
    ).find((b) => b.textContent?.trim() === 'Keep editing')!;
    stay.click();
    expect(await nav).toBe(false);
    expect(TestBed.inject(Location).path()).toBe('/my-recipes/new');
  });

  it('cancels back to the recipe without saving', async () => {
    const harness = await open('/my-recipes/7/edit');
    q<HTMLAnchorElement>(harness, 'a.cancel').click();
    await settle(harness);

    expect(TestBed.inject(Location).path()).toBe('/my-recipes/7');
    expect(api.update).not.toHaveBeenCalled();
  });

  it('names whether a row button acts on an ingredient or a step', async () => {
    const harness = await open('/my-recipes/7/edit');
    const labels = Array.from(
      el(harness).querySelectorAll('button[aria-label]'),
      (b) => b.getAttribute('aria-label'),
    );
    expect(labels).toContain('Remove ingredient 1');
    expect(labels).toContain('Remove step 1');
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('edits an existing recipe in place', async () => {
    const harness = await open('/my-recipes/7/edit');
    expect(q<HTMLInputElement>(harness, '#recipe-title').value).toBe(
      'Pancakes',
    );
    type(q(harness, '#recipe-title'), 'Fluffy pancakes');
    await settle(harness);
    await submit(harness);
    await settle(harness);

    expect(api.update).toHaveBeenCalledWith(
      '7',
      expect.objectContaining({ title: 'Fluffy pancakes', category: 'Pasta' }),
    );
    expect(TestBed.inject(Location).path()).toBe('/my-recipes/7');
  });
});

describe('toRecipeInput', () => {
  it('trims text and drops empty rows', () => {
    expect(
      toRecipeInput({
        title: ' Pie ',
        category: '',
        imageAddress: ' ',
        ingredients: [
          { key: 1, name: ' Flour ', measure: '' },
          { key: 2, name: ' ', measure: '2' },
        ],
        steps: [
          { key: 3, text: '' },
          { key: 4, text: ' Bake. ' },
        ],
      }),
    ).toEqual({
      title: 'Pie',
      category: null,
      imageAddress: null,
      ingredients: [{ name: 'Flour', measure: null }],
      steps: ['Bake.'],
    });
  });
});
