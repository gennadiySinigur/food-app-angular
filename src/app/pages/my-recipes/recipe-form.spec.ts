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
import { Observable, Subject, of, throwError } from 'rxjs';

import { provideFakeAuth } from '../../../testing/auth';
import { provideFakeMealDb } from '../../../testing/meal-db';
import {
  FakeMyRecipes,
  fakeMyRecipes,
  myRecipe,
  problem,
  provideFakeMyRecipes,
} from '../../../testing/my-recipes';
import { I18nService } from '../../core/i18n/i18n.service';
import type { Violation } from '../../core/api/api-error';
import type { RecipeDraft } from '../../core/drafts/recipe-drafts';
import type { MyRecipe, RecipeInput } from '../../core/models/recipe';
import { ToastService } from '../../ui/toast';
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

  async function open(
    url: string,
    recipes = [myRecipe('7', 'Pancakes')],
    user = 'auth0|ana',
  ) {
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
        provideFakeAuth({ sub: user }),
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
      0,
    );
    expect(TestBed.inject(Location).path()).toBe('/my-recipes/100');
    expect(localStorage.getItem('zk.user-draft.auth0|ana.new')).toBeNull();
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

  describe('when a save reached the server but looked failed', () => {
    const wait = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms));

    /** Creates once per key like food-api; the first answer is lost. */
    function loseFirstAnswer(): Map<string, RecipeInput> {
      const saved = new Map<string, RecipeInput>();
      let first = true;
      api.create.mockImplementation((recipe: RecipeInput, key?: string) => {
        saved.set(key!, recipe);
        if (first) {
          first = false;
          return throwError(() => new HttpErrorResponse({ status: 504 }));
        }
        return of(myRecipe('100', recipe.title));
      });
      return saved;
    }

    async function write(harness: RouterTestingHarness, title: string) {
      type(q(harness, '#recipe-title'), title);
      type(q(harness, '.ing-name'), 'Water');
      type(q(harness, '.step-text'), 'Boil the water.');
      await settle(harness);
    }

    async function save(harness: RouterTestingHarness) {
      await submit(harness);
      await settle(harness);
    }

    const titles = (saved: Map<string, RecipeInput>) =>
      Array.from(saved.values(), (recipe) => recipe.title);

    const discard = async (harness: RouterTestingHarness) => {
      q<HTMLButtonElement>(harness, '.notice button').click();
      await settle(harness);
    };

    /** A reload, or the tab closed and opened again. */
    const reopen = () => {
      TestBed.resetTestingModule();
      return open('/my-recipes/new');
    };

    it('keeps it when the draft is discarded for another recipe', async () => {
      let harness = await open('/my-recipes/new');
      const saved = loseFirstAnswer();
      await write(harness, 'Tea');
      await save(harness);
      await wait(450);

      const server = api.create.getMockImplementation()!;
      harness = await reopen();
      api.create.mockImplementation(server);
      await discard(harness);
      await write(harness, 'Coffee');
      await save(harness);

      expect(titles(saved)).toEqual(['Tea', 'Coffee']);
    });

    it('keeps it when the form is emptied for another recipe', async () => {
      const harness = await open('/my-recipes/new');
      const saved = loseFirstAnswer();
      await write(harness, 'Tea');
      await save(harness);
      type(q(harness, '#recipe-title'), '');
      type(q(harness, '.ing-name'), '');
      type(q(harness, '.step-text'), '');
      await settle(harness);
      await write(harness, 'Coffee');
      await save(harness);

      expect(titles(saved)).toEqual(['Tea', 'Coffee']);
    });

    it('updates it when the restored draft is saved again', async () => {
      let harness = await open('/my-recipes/new');
      const saved = loseFirstAnswer();
      await write(harness, 'Tea');
      await save(harness);
      type(q(harness, '#recipe-title'), 'Green tea');
      await settle(harness);
      await wait(450);

      const server = api.create.getMockImplementation()!;
      harness = await reopen();
      api.create.mockImplementation(server);
      expect(q<HTMLInputElement>(harness, '#recipe-title').value).toBe(
        'Green tea',
      );
      await save(harness);

      expect(titles(saved)).toEqual(['Green tea']);
    });

    it('updates it when the page closes right after the save', async () => {
      let harness = await open('/my-recipes/new');
      const saved = loseFirstAnswer();
      await write(harness, 'Tea');
      await save(harness);

      const server = api.create.getMockImplementation()!;
      harness = await reopen();
      api.create.mockImplementation(server);
      await save(harness);

      expect(titles(saved)).toEqual(['Tea']);
    });

    it('keeps it when another tab finished the draft open here', async () => {
      const harness = await open('/my-recipes/new');
      const saved = loseFirstAnswer();
      await write(harness, 'Tea');
      await save(harness);
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'zk.user-draft.auth0|ana.new',
          oldValue: localStorage.getItem('zk.user-draft.auth0|ana.new'),
          newValue: null,
        }),
      );
      await write(harness, 'Coffee');
      await save(harness);

      expect(titles(saved)).toEqual(['Tea', 'Coffee']);
    });

    it('keeps it when another tab saves a different new recipe', async () => {
      const harness = await open('/my-recipes/new');
      const saved = loseFirstAnswer();
      const other = TestBed.createComponent(RecipeFormPage);
      // TestBed takes the first form off the page; both must stay submittable.
      document.body.append(harness.fixture.nativeElement);
      other.detectChanges();
      await write(harness, 'Tea');
      await save(harness);

      const tab = other.nativeElement as HTMLElement;
      type(tab.querySelector('#recipe-title')!, 'Coffee');
      type(tab.querySelector('.ing-name')!, 'Beans');
      type(tab.querySelector('.step-text')!, 'Brew.');
      // Real tabs don't share a router; here it now asks to leave the first form.
      tab.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
      await wait(0);

      expect(titles(saved)).toEqual(['Tea', 'Coffee']);
    });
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
    expect(localStorage.getItem('zk.user-draft.auth0|ana.new')).toContain(
      'Half-typed stew',
    );

    TestBed.resetTestingModule();
    harness = await open('/my-recipes/new');
    expect(q<HTMLInputElement>(harness, '#recipe-title').value).toBe(
      'Half-typed stew',
    );
    expect(el(harness).textContent).toContain('changes you hadn’t saved');
  });

  describe('on a shared computer', () => {
    const title = (harness: RouterTestingHarness) =>
      q<HTMLInputElement>(harness, '#recipe-title').value;

    /** Logs in as `user` in a freshly loaded page and types a title there. */
    async function openAs(user: string, url = '/my-recipes/new') {
      TestBed.resetTestingModule();
      return open(url, [myRecipe('7', 'Pancakes')], user);
    }

    async function draft(harness: RouterTestingHarness, text: string) {
      type(q(harness, '#recipe-title'), text);
      await settle(harness);
      await new Promise((resolve) => setTimeout(resolve, 450));
    }

    it.each(['/my-recipes/new', '/my-recipes/7/edit'])(
      'keeps drafts of %s apart for each user',
      async (url) => {
        await draft(await openAs('auth0|ana', url), 'Ana’s secret pie');

        let harness = await openAs('google-oauth2|1', url);
        expect(title(harness)).not.toContain('Ana');
        expect(harness.routeNativeElement!.textContent).not.toContain(
          'changes you hadn’t saved',
        );
        await draft(harness, 'Bogdan’s soup');

        harness = await openAs('auth0|ana', url);
        expect(title(harness)).toBe('Ana’s secret pie');
        harness = await openAs('google-oauth2|1', url);
        expect(title(harness)).toBe('Bogdan’s soup');
      },
    );

    it('removes drafts from before they had an owner', async () => {
      const old = JSON.stringify({
        recipe: {
          title: 'Whose is this?',
          category: null,
          imageAddress: null,
          ingredients: [],
          steps: [],
        },
        savedAt: 1,
      });
      localStorage.setItem('zk.draft.new', old);
      localStorage.setItem('zk.draft.edit:7', old);
      localStorage.setItem('zk.theme', 'dark');

      const harness = await openAs('auth0|ana');
      expect(title(harness)).toBe('');
      expect(Object.keys(localStorage)).not.toContain('zk.draft.new');
      expect(Object.keys(localStorage)).not.toContain('zk.draft.edit:7');
      expect(localStorage.getItem('zk.theme')).toBe('dark');
    });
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
      0,
    );
    expect(TestBed.inject(Location).path()).toBe('/my-recipes/7');
  });

  describe('when food-api refuses the recipe', () => {
    const url = '/my-recipes/7/edit';
    const toasts = () =>
      TestBed.inject(ToastService)
        .toasts()
        .map((toast) => toast.message);
    const marked = (harness: RouterTestingHarness) =>
      Array.from(el(harness).querySelectorAll('[aria-invalid]'));
    /** The error text that a control points at. */
    const errorOf = (harness: RouterTestingHarness, control: Element) =>
      control
        .getAttribute('aria-describedby')!
        .split(' ')
        .map((id) => q(harness, `#${id}`).textContent!.trim())
        .at(-1);

    /** Opens the recipe and saves it; the first answer names these fields. */
    async function refuse(
      violations: Violation[],
      recipe: Partial<MyRecipe> = {},
    ) {
      const harness = await open(url, [myRecipe('7', 'Pancakes', recipe)]);
      await fail(harness, problem(400, 'recipe_invalid', { violations }));
      return harness;
    }

    async function fail(harness: RouterTestingHarness, error: unknown) {
      api.update.mockReturnValueOnce(throwError(() => error));
      await submit(harness);
      await settle(harness);
    }

    it('points at the wrong field until it is corrected', async () => {
      const harness = await refuse(
        [{ field: 'imageAddress', code: 'pattern' }],
        { imageAddress: 'HTTPS://example.com/pancakes.jpg' },
      );

      const photo = q<HTMLInputElement>(harness, '#recipe-photo');
      expect(marked(harness)).toEqual([photo]);
      expect(errorOf(harness, photo)).toBe(
        'Use a link that starts with https://',
      );
      expect(document.activeElement).toBe(photo);
      expect(toasts()).toEqual([]);

      type(photo, 'https://example.com/pancakes.jpg');
      await settle(harness);
      expect(marked(harness)).toEqual([]);
      await submit(harness);
      await settle(harness);
      expect(TestBed.inject(Location).path()).toBe('/my-recipes/7');
    });

    it('points at the first ingredient over the limit', async () => {
      const harness = await refuse(
        [{ field: 'ingredients', code: 'size', max: 2 }],
        {
          ingredients: ['Flour', 'Milk', 'Eggs', 'Salt'].map((name) => ({
            name,
            measure: null,
          })),
        },
      );
      const removeLast = async () => {
        const rows = el(harness).querySelectorAll('.ingredient-row');
        rows[rows.length - 1]
          .querySelector<HTMLButtonElement>('.row-btn:last-child')!
          .click();
        await settle(harness);
      };

      const third = el(harness).querySelectorAll('.ing-name')[2];
      expect(marked(harness)).toEqual([third]);
      expect(errorOf(harness, third)).toBe('You can save up to 2');
      expect(document.activeElement).toBe(third);

      await removeLast();
      expect(q(harness, '#ingredients-error')).not.toBeNull();
      await removeLast();
      expect(q(harness, '#ingredients-error')).toBeNull();
    });

    it('finds the row, though empty rows are not sent', async () => {
      const harness = await open(url, [
        myRecipe('7', 'Pancakes', {
          ingredients: ['Flour', 'Milk', 'Eggs'].map((name) => ({
            name,
            measure: '1',
          })),
          steps: ['Mix.', 'Fry.'],
        }),
      ]);
      type(q(harness, '.ing-name'), '');
      type(q(harness, '.step-text'), '');
      await settle(harness);
      await fail(
        harness,
        problem(400, 'recipe_invalid', {
          violations: [
            { field: 'steps[0]', code: 'size', max: 4000 },
            { field: 'ingredients[1].measure', code: 'size', max: 100 },
          ],
        }),
      );

      const measure = el(harness).querySelectorAll('.ing-measure')[2];
      const step = el(harness).querySelectorAll('.step-text')[1];
      expect(marked(harness)).toEqual([measure, step]);
      expect(errorOf(harness, measure)).toBe(
        'You can save up to 100 characters',
      );
      expect(errorOf(harness, step)).toBe('You can save up to 4000 characters');
      // The first on the page, not the first in the answer.
      expect(document.activeElement).toBe(measure);
    });

    it('says it in the user’s language, also after a switch', async () => {
      const harness = await refuse([{ field: 'title', code: 'size', max: 5 }]);
      TestBed.inject(I18nService).setLanguage('ru');
      await settle(harness);

      expect(errorOf(harness, q(harness, '#recipe-title'))).toBe(
        'Можно сохранить не больше 5 знаков',
      );
    });

    it('marks the field for a reason it doesn’t know', async () => {
      const harness = await refuse([{ field: 'category', code: 'retired' }]);
      expect(errorOf(harness, q(harness, '#recipe-category'))).toBe(
        'This can’t be saved as it is',
      );
    });

    it('doesn’t mark what was corrected while the save was running', async () => {
      const harness = await open(url);
      const answer = new Subject<MyRecipe>();
      api.update.mockReturnValueOnce(answer);
      await submit(harness);
      type(q(harness, '#recipe-title'), 'Thin pancakes');
      answer.error(
        problem(400, 'recipe_invalid', {
          violations: [{ field: 'title', code: 'size', max: 5 }],
        }),
      );
      await settle(harness);

      expect(marked(harness)).toEqual([]);
      expect(toasts()).toHaveLength(1);
    });

    it.each([
      [
        'a field it doesn’t have',
        problem(400, 'recipe_invalid', {
          violations: [{ field: 'servings', code: 'required' }],
        }),
      ],
      [
        'no code, as before the codes',
        new HttpErrorResponse({ status: 400, error: { errors: {} } }),
      ],
    ])('asks to check the fields for %s', async (_, error) => {
      const harness = await open(url);
      await fail(harness, error);

      expect(marked(harness)).toEqual([]);
      expect(toasts()).toEqual([expect.stringContaining('Check the fields')]);
    });

    it.each([
      ['food-api failed', problem(500, 'internal_server_error')],
      ['the server didn’t answer', new HttpErrorResponse({ status: 504 })],
      ['the address is wrong', problem(404, 'not_found')],
    ])('offers to try again when %s', async (_, error) => {
      const harness = await open(url);
      await fail(harness, error);

      expect(toasts()).toEqual([expect.stringContaining('try again')]);
      expect(el(harness).textContent).not.toContain('deleted elsewhere');
    });

    it('understands a food-api from before the codes', async () => {
      const harness = await open(url);
      const current = myRecipe('7', 'Phone pancakes', { version: 1 });
      await fail(
        harness,
        new HttpErrorResponse({ status: 409, error: { current } }),
      );
      expect(q(harness, '#recipe-conflict')).not.toBeNull();
      Array.from(el(harness).querySelectorAll('button'))
        .find((b) => b.textContent?.trim() === 'Keep the other one')!
        .click();
      await settle(harness);

      await fail(harness, new HttpErrorResponse({ status: 404 }));
      expect(el(harness).textContent).toContain('deleted elsewhere');
    });
  });

  describe('when the recipe changes somewhere else', () => {
    const draftKey = 'zk.user-draft.auth0|ana.edit:7';
    const url = '/my-recipes/7/edit';
    const title = (harness: RouterTestingHarness) =>
      q<HTMLInputElement>(harness, '#recipe-title').value;
    const stored = () => api.store.map((r) => r.title);
    const conflict = (harness: RouterTestingHarness) =>
      q<HTMLElement>(harness, '#recipe-conflict');
    const kept = () =>
      JSON.parse(localStorage.getItem(draftKey)!) as RecipeDraft;

    async function write(harness: RouterTestingHarness, text: string) {
      type(q(harness, '#recipe-title'), text);
      await settle(harness);
    }

    async function save(harness: RouterTestingHarness) {
      await submit(harness);
      await settle(harness);
    }

    async function press(harness: RouterTestingHarness, label: string) {
      Array.from(el(harness).querySelectorAll('button'))
        .find((b) => b.textContent?.trim() === label)!
        .click();
      await settle(harness);
      await settle(harness);
    }

    /** Another device edits the stored recipe. */
    const editElsewhere = (text: string) =>
      api.service.get('7').subscribe((r) => {
        api.store[0] = { ...r, title: text, version: r.version + 1 };
      });

    /** The next save is stored, but its answer never arrives. */
    function loseNextAnswer(method: 'create' | 'update') {
      const real = api[method].getMockImplementation() as (
        ...args: unknown[]
      ) => Observable<unknown>;
      api[method].mockImplementationOnce((...args: unknown[]) => {
        real(...args).subscribe();
        return throwError(() => new HttpErrorResponse({ status: 504 }));
      });
    }

    const draftStored = () =>
      new Promise((resolve) => setTimeout(resolve, 450));

    /** A reload, with the same recipes on the server. */
    async function reopen(recipes = api.store) {
      TestBed.resetTestingModule();
      return open(url, recipes);
    }

    it('doesn’t overwrite the other edit and keeps the text', async () => {
      const harness = await open(url);
      await write(harness, 'Laptop pancakes');
      editElsewhere('Phone pancakes');
      await save(harness);

      expect(stored()).toEqual(['Phone pancakes']);
      expect(title(harness)).toBe('Laptop pancakes');
      expect(conflict(harness).textContent).toContain('changed elsewhere');
      expect(document.activeElement).toBe(conflict(harness));
      expect(conflict(harness).querySelector('a')!.getAttribute('href')).toBe(
        '/my-recipes/7',
      );

      // Save alone doesn't choose, however often it is pressed.
      await save(harness);
      expect(api.update).toHaveBeenCalledTimes(1);
      expect(stored()).toEqual(['Phone pancakes']);
    });

    it('saves this text when it is chosen', async () => {
      const harness = await open(url);
      await write(harness, 'Laptop pancakes');
      editElsewhere('Phone pancakes');
      await save(harness);
      await press(harness, 'Keep mine');

      expect(stored()).toEqual(['Laptop pancakes']);
      expect(localStorage.getItem(draftKey)).toBeNull();
      expect(TestBed.inject(Location).path()).toBe('/my-recipes/7');
    });

    it('asks again when it changes once more before the choice', async () => {
      const harness = await open(url);
      await write(harness, 'Laptop pancakes');
      editElsewhere('Phone pancakes');
      await save(harness);
      editElsewhere('Tablet pancakes');
      await press(harness, 'Keep mine');

      expect(stored()).toEqual(['Tablet pancakes']);
      expect(conflict(harness)).not.toBeNull();
      expect(title(harness)).toBe('Laptop pancakes');
    });

    it('goes on from the other version when that is chosen', async () => {
      const harness = await open(url);
      await write(harness, 'Laptop pancakes');
      editElsewhere('Phone pancakes');
      await save(harness);
      await press(harness, 'Keep the other one');

      expect(title(harness)).toBe('Phone pancakes');
      expect(conflict(harness)).toBeNull();
      expect(localStorage.getItem(draftKey)).toBeNull();

      await write(harness, 'Phone pancakes, fluffier');
      await save(harness);
      expect(stored()).toEqual(['Phone pancakes, fluffier']);
    });

    it('doesn’t lay an old draft over a newer edit', async () => {
      let harness = await open(url);
      await write(harness, 'Old draft');
      await draftStored();
      editElsewhere('Newer edit');
      harness = await reopen();

      expect(title(harness)).toBe('Old draft');
      expect(conflict(harness)).not.toBeNull();
      expect(el(harness).textContent).not.toContain('We brought back');
      await save(harness);
      expect(stored()).toEqual(['Newer edit']);

      // The question is still there after one more reload.
      await draftStored();
      harness = await reopen();
      expect(conflict(harness)).not.toBeNull();
      await press(harness, 'Keep the other one');
      expect(title(harness)).toBe('Newer edit');
    });

    it('restores a draft of the current version without asking', async () => {
      let harness = await open(url);
      await write(harness, 'My draft');
      await draftStored();
      harness = await reopen();

      expect(title(harness)).toBe('My draft');
      expect(conflict(harness)).toBeNull();
      expect(el(harness).textContent).toContain('We brought back');
      await save(harness);
      expect(stored()).toEqual(['My draft']);
    });

    it('asks about a draft from before recipes had versions', async () => {
      let harness = await open(url);
      await write(harness, 'My draft');
      await draftStored();
      const { version, sent, ...old } = kept();
      expect(version).toBe(0);
      expect(sent).toBeUndefined();
      localStorage.setItem(draftKey, JSON.stringify(old));
      harness = await reopen();

      expect(title(harness)).toBe('My draft');
      expect(conflict(harness)).not.toBeNull();
      await press(harness, 'Keep mine');
      expect(stored()).toEqual(['My draft']);
    });

    describe('but it was this form’s own save, and only the answer was lost', () => {
      it('saves the same text again', async () => {
        const harness = await open(url);
        loseNextAnswer('update');
        await write(harness, 'First');
        await save(harness);
        expect(TestBed.inject(Location).path()).toBe(url);
        await save(harness);

        expect(stored()).toEqual(['First']);
        expect(TestBed.inject(Location).path()).toBe('/my-recipes/7');
      });

      it('saves text changed since, without asking', async () => {
        const harness = await open(url);
        loseNextAnswer('update');
        await write(harness, 'First');
        await save(harness);
        await write(harness, 'Second');
        await save(harness);

        expect(stored()).toEqual(['Second']);
        expect(TestBed.inject(Location).path()).toBe('/my-recipes/7');
      });

      it('knows it after several attempts, whichever arrived', async () => {
        const harness = await open(url);
        loseNextAnswer('update');
        await write(harness, 'First');
        await save(harness);
        await write(harness, 'Second');
        for (let i = 0; i < 4; i++) {
          api.update.mockReturnValueOnce(
            throwError(() => new HttpErrorResponse({ status: 0 })),
          );
          await save(harness);
        }
        await write(harness, 'Third');
        await save(harness);

        expect(stored()).toEqual(['Third']);
      });

      it.each([
        ['right after the save', false],
        ['after more typing', true],
      ])('knows it after a reload %s', async (_, typed) => {
        let harness = await open(url);
        loseNextAnswer('update');
        await write(harness, 'First');
        await save(harness);
        if (typed) {
          await write(harness, 'Second');
          await draftStored();
        }
        harness = await reopen();

        expect(title(harness)).toBe(typed ? 'Second' : 'First');
        expect(conflict(harness)).toBeNull();
        await save(harness);
        expect(stored()).toEqual([typed ? 'Second' : 'First']);
      });

      it('still asks when someone edited it after that', async () => {
        const harness = await open(url);
        loseNextAnswer('update');
        await write(harness, 'First');
        await save(harness);
        editElsewhere('Phone pancakes');
        await write(harness, 'Second');
        await save(harness);

        expect(stored()).toEqual(['Phone pancakes']);
        expect(conflict(harness)).not.toBeNull();
        expect(title(harness)).toBe('Second');
      });
    });

    describe('and it is a new one whose first save looked failed', () => {
      async function saveTea() {
        const harness = await open('/my-recipes/new', []);
        loseNextAnswer('create');
        type(q(harness, '.ing-name'), 'Water');
        type(q(harness, '.step-text'), 'Boil.');
        await write(harness, 'Tea');
        await save(harness);
        expect(stored()).toEqual(['Tea']);
        return harness;
      }

      it('keeps updating it through lost answers', async () => {
        const harness = await saveTea();
        loseNextAnswer('create');
        await write(harness, 'Green tea');
        await save(harness);
        await write(harness, 'Mint tea');
        await save(harness);

        expect(stored()).toEqual(['Mint tea']);
        expect(TestBed.inject(Location).path()).toBe('/my-recipes/100');
      });

      it('sends a version for a draft from before versions too', async () => {
        const { title, ingredients, steps } = myRecipe('', 'Tea');
        localStorage.setItem(
          'zk.user-draft.auth0|ana.new',
          JSON.stringify({
            recipe: { title, ingredients, steps },
            createKey: 'key-12345678',
            savedAt: 1,
          }),
        );
        const harness = await open('/my-recipes/new', []);
        await save(harness);

        expect(stored()).toEqual(['Tea']);
        expect(api.create).toHaveBeenCalledWith(
          expect.objectContaining({ title: 'Tea' }),
          'key-12345678',
          0,
        );
      });

      it('asks when it was edited elsewhere', async () => {
        const harness = await saveTea();
        api.store[0] = { ...api.store[0], title: 'Phone tea', version: 1 };
        await write(harness, 'Green tea');
        await save(harness);
        expect(stored()).toEqual(['Phone tea']);
        expect(title(harness)).toBe('Green tea');

        await press(harness, 'Keep the other one');
        expect(stored()).toEqual(['Phone tea']);
        expect(TestBed.inject(Location).path()).toBe('/my-recipes/100');
        expect(localStorage.getItem('zk.user-draft.auth0|ana.new')).toBeNull();
      });
    });

    describe('by being deleted', () => {
      it('offers to save the text as a new recipe', async () => {
        const harness = await open(url);
        await write(harness, 'Laptop pancakes');
        api.store.length = 0;
        await save(harness);
        expect(el(harness).textContent).toContain('deleted elsewhere');
        expect(title(harness)).toBe('Laptop pancakes');

        await save(harness);
        expect(stored()).toEqual(['Laptop pancakes']);
        expect(TestBed.inject(Location).path()).toBe('/my-recipes/100');
        expect(localStorage.getItem(draftKey)).toBeNull();
      });

      it('brings the text back after a reload, changed or not', async () => {
        let harness = await open(url);
        api.store.length = 0;
        await save(harness);
        await draftStored();
        harness = await reopen();

        expect(title(harness)).toBe('Pancakes');
        expect(el(harness).textContent).toContain('deleted elsewhere');
        await save(harness);
        expect(stored()).toEqual(['Pancakes']);
      });

      it('makes one copy when the answer to that is lost', async () => {
        const harness = await open(url);
        await write(harness, 'Laptop pancakes');
        api.store.length = 0;
        await save(harness);
        loseNextAnswer('create');
        await save(harness);
        await save(harness);

        expect(stored()).toEqual(['Laptop pancakes']);
      });

      it('shows that it is gone when there is no draft of it', async () => {
        const harness = await open(url, []);
        expect(el(harness).textContent).toContain('Recipe not found');
        expect(q(harness, 'form')).toBeNull();
      });
    });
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
