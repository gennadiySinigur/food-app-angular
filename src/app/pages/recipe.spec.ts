import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { meal, provideFakeMealDb } from '../../testing/meal-db';
import { IngredientChecks } from '../core/cooking/ingredient-checks';
import { I18nService } from '../core/i18n/i18n.service';
import RecipePage, { safeExternalUrl } from './recipe';

describe('RecipePage', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => sessionStorage.clear());

  async function open(id: string, fail = false) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'recipes/:id', component: RecipePage }],
          withComponentInputBinding(),
        ),
        provideFakeMealDb({
          fail,
          details: {
            '52874': meal('52874', 'Beef and Mustard Pie', {
              strIngredient1: 'Beef',
              strMeasure1: '1kg',
              strIngredient2: 'Mustard',
              strMeasure2: '2 tbs',
              strIngredient3: '',
              strInstructions: 'Preheat the oven.\r\nBrown the beef.',
              strYoutube: 'https://www.youtube.com/watch?v=nMyBC9staMU',
              strSource: 'javascript:alert(1)',
            }),
          },
        }),
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/recipes/${id}`);
    await harness.fixture.whenStable();
    return harness;
  }

  it('shows ingredients without empty slots and numbered steps', async () => {
    const harness = await open('52874');
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')?.textContent).toContain(
      'Beef and Mustard Pie',
    );
    expect(el.querySelectorAll('.ingredient').length).toBe(2);
    expect(
      Array.from(el.querySelectorAll('.step-text')).map((s) =>
        s.textContent?.trim(),
      ),
    ).toEqual(['Preheat the oven.', 'Brown the beef.']);
    expect(el.querySelector('.progress')?.textContent).toContain('2 items');
  });

  it('names the recipe in the browser tab', async () => {
    await open('52874');
    expect(document.title).toBe('Beef and Mustard Pie · Zest Kitchen');
  });

  it('counts ticked ingredients', async () => {
    const harness = await open('52874');
    const el = harness.routeNativeElement!;
    (el.querySelector('.ingredient input') as HTMLInputElement).click();
    await harness.fixture.whenStable();
    expect(el.querySelector('.progress')?.textContent).toContain(
      '1 of 2 ready',
    );
    expect(el.querySelector('.ingredient')?.classList).toContain('is-done');
  });

  it('links YouTube and drops unsafe links', async () => {
    const harness = await open('52874');
    const links = Array.from(
      harness.routeNativeElement!.querySelectorAll('.links a'),
    );
    expect(links.length).toBe(1);
    expect(links[0].getAttribute('href')).toBe(
      'https://www.youtube.com/watch?v=nMyBC9staMU',
    );
  });

  it('says when the recipe does not exist', async () => {
    const harness = await open('404');
    expect(harness.routeNativeElement!.textContent).toContain(
      'Recipe not found',
    );
  });

  it('starts cooking mode and keeps ticks for it', async () => {
    const harness = await open('52874');
    const el = harness.routeNativeElement!;
    expect(el.querySelector('.cook-start')?.getAttribute('href')).toBe(
      '/recipes/52874/cook',
    );
    (el.querySelector('.ingredient input') as HTMLInputElement).click();
    await harness.fixture.whenStable();
    expect([...TestBed.inject(IngredientChecks).checked('meal:52874')]).toEqual(
      [0],
    );
  });

  it('offers a retry when loading fails', async () => {
    const harness = await open('52874', true);
    expect(
      harness.routeNativeElement!.querySelector('[role="alert"]')?.textContent,
    ).toContain('Try again');
  });
});

describe('safeExternalUrl', () => {
  it('accepts http(s) only', () => {
    expect(safeExternalUrl('https://bbc.co.uk/food')).toBe(
      'https://bbc.co.uk/food',
    );
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('')).toBeNull();
    expect(safeExternalUrl('not a url')).toBeNull();
  });
});
