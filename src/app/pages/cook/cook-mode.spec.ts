import { Location } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { meal, provideFakeMealDb } from '../../../testing/meal-db';
import { IngredientChecks } from '../../core/cooking/ingredient-checks';
import { I18nService } from '../../core/i18n/i18n.service';
import { ToastService } from '../../ui/toast';
import MealCookPage from './meal-cook';

@Component({ template: 'Recipe page' })
class RecipeStub {}

async function settle(harness: RouterTestingHarness): Promise<void> {
  harness.fixture.detectChanges();
  await new Promise((resolve) => setTimeout(resolve));
  await harness.fixture.whenStable();
  harness.fixture.detectChanges();
}

describe('Cooking mode', () => {
  const realWakeLock = Object.getOwnPropertyDescriptor(navigator, 'wakeLock');
  let release: ReturnType<typeof vi.fn>;
  let request: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sessionStorage.clear();
    release = vi.fn(() => Promise.resolve());
    request = vi.fn(() =>
      Promise.resolve({
        released: false,
        release,
        addEventListener: vi.fn(),
      }),
    );
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: { request },
    });
  });

  afterEach(() => {
    sessionStorage.clear();
    if (realWakeLock) {
      Object.defineProperty(navigator, 'wakeLock', realWakeLock);
    } else {
      delete (navigator as { wakeLock?: unknown }).wakeLock;
    }
  });

  async function open(url = '/recipes/52874/cook') {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: 'recipes/:id/cook', component: MealCookPage },
            { path: 'recipes/:id', component: RecipeStub },
          ],
          withComponentInputBinding(),
        ),
        provideFakeMealDb({
          details: {
            '52874': meal('52874', 'Beef and Mustard Pie', {
              strIngredient1: 'Beef',
              strMeasure1: '1kg',
              strIngredient2: 'Mustard',
              strMeasure2: '2 tbs',
              strInstructions: 'Preheat the oven.\r\nBrown the beef.',
            }),
          },
        }),
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await settle(harness);
    return harness;
  }

  const el = (harness: RouterTestingHarness) => harness.routeNativeElement!;
  const text = (harness: RouterTestingHarness, selector: string) =>
    el(harness).querySelector(selector)?.textContent?.trim();
  const press = async (harness: RouterTestingHarness, selector: string) => {
    el(harness).querySelector<HTMLButtonElement>(selector)!.click();
    await settle(harness);
  };
  const key = async (harness: RouterTestingHarness, name: string) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: name }));
    await settle(harness);
  };
  const path = () => TestBed.inject(Location).path();

  it('starts with the ingredients, then walks through every step', async () => {
    const harness = await open();
    expect(text(harness, '.counter')).toBe('Get your ingredients ready');
    expect(el(harness).querySelectorAll('.ingredient').length).toBe(2);
    expect(text(harness, '.next')).toBe('Go to step 1');
    expect(
      el(harness).querySelector('.previous')?.getAttribute('aria-disabled'),
    ).toBe('true');

    await press(harness, '.next');
    expect(text(harness, '.counter')).toBe('Step 1 of 2');
    expect(text(harness, '.step-text')).toBe('Preheat the oven.');
    expect(path()).toBe('/recipes/52874/cook?step=1');

    await press(harness, '.next');
    expect(text(harness, '.counter')).toBe('Step 2 of 2');
    expect(text(harness, '.next')).toBe('Finish');

    await press(harness, '.previous');
    expect(text(harness, '.step-text')).toBe('Preheat the oven.');
  });

  it('opens at the step in the address, within range', async () => {
    let harness = await open('/recipes/52874/cook?step=2');
    expect(text(harness, '.step-text')).toBe('Brown the beef.');

    TestBed.resetTestingModule();
    harness = await open('/recipes/52874/cook?step=9');
    expect(text(harness, '.counter')).toBe('Step 2 of 2');
  });

  it('moves with the arrow keys and closes with Escape', async () => {
    const harness = await open();
    await key(harness, 'ArrowRight');
    await key(harness, 'ArrowRight');
    await key(harness, 'ArrowRight'); // no further than the last step
    expect(text(harness, '.counter')).toBe('Step 2 of 2');
    await key(harness, 'ArrowLeft');
    expect(text(harness, '.counter')).toBe('Step 1 of 2');

    await key(harness, 'Escape');
    expect(path()).toBe('/recipes/52874');
  });

  it('shares ingredient ticks and clears them when the dish is done', async () => {
    const harness = await open();
    const checks = TestBed.inject(IngredientChecks);
    el(harness).querySelector<HTMLInputElement>('.ingredient input')!.click();
    await settle(harness);
    expect([...checks.checked('meal:52874')]).toEqual([0]);
    expect(text(harness, '.progress')).toBe('1 of 2 ready');

    const success = vi.spyOn(TestBed.inject(ToastService), 'success');
    await press(harness, '.next');
    await press(harness, '.next');
    await press(harness, '.next'); // Finish
    expect(success).toHaveBeenCalledWith('Enjoy your meal!');
    expect(path()).toBe('/recipes/52874');
    expect(checks.checked('meal:52874').size).toBe(0);
  });

  it('keeps the screen on while open and lets go when closed', async () => {
    const harness = await open();
    expect(request).toHaveBeenCalledWith('screen');
    expect(text(harness, '.awake')).toBe(
      'Your screen stays on while you cook.',
    );

    await harness.navigateByUrl('/recipes/52874');
    expect(release).toHaveBeenCalled();
  });

  it('works where the browser cannot keep the screen on', async () => {
    delete (navigator as { wakeLock?: unknown }).wakeLock;
    const harness = await open();
    expect(el(harness).querySelector('.awake')).toBeNull();
    await press(harness, '.next');
    expect(text(harness, '.counter')).toBe('Step 1 of 2');
  });
});
