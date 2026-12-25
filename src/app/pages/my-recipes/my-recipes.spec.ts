import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { provideFakeAuth } from '../../../testing/auth';
import { provideFakeMealDb } from '../../../testing/meal-db';
import {
  FakeMyRecipes,
  fakeMyRecipes,
  myRecipe,
  provideFakeMyRecipes,
  summary,
} from '../../../testing/my-recipes';
import { environment } from '../../../environments/environment';
import { RETRY_PAUSE_MS } from '../../core/api/waking-retry';
import { I18nService } from '../../core/i18n/i18n.service';
import MyRecipesPage from './my-recipes';

async function settle(harness: RouterTestingHarness): Promise<void> {
  harness.fixture.detectChanges();
  await new Promise((resolve) => setTimeout(resolve));
  await harness.fixture.whenStable();
  harness.fixture.detectChanges();
}

function dialogButton(label: string): HTMLButtonElement {
  const button = Array.from(
    document.querySelectorAll<HTMLButtonElement>('zk-confirm-dialog button'),
  ).find((b) => b.textContent?.trim() === label);
  if (!button) {
    throw new Error(`No dialog button "${label}"`);
  }
  return button;
}

describe('MyRecipesPage', () => {
  let api: FakeMyRecipes;

  async function open(
    recipes = [myRecipe('a', 'Apple pie'), myRecipe('b', 'Borscht')],
  ) {
    api = fakeMyRecipes(recipes);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'my-recipes', component: MyRecipesPage }],
          withComponentInputBinding(),
        ),
        provideFakeAuth({ sub: 'auth0|ana' }),
        provideFakeMealDb(),
        provideFakeMyRecipes(api),
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/my-recipes');
    await settle(harness);
    return harness;
  }

  afterEach(() =>
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((el) => (el.innerHTML = '')),
  );

  function names(harness: RouterTestingHarness): string[] {
    return Array.from(
      harness.routeNativeElement!.querySelectorAll('.name'),
    ).map((n) => n.textContent!.trim());
  }

  it('lists the recipes and filters them by name', async () => {
    const harness = await open();
    expect(names(harness)).toEqual(['Apple pie', 'Borscht']);

    const search =
      harness.routeNativeElement!.querySelector<HTMLInputElement>(
        '#my-search',
      )!;
    search.value = 'bor';
    search.dispatchEvent(new Event('input'));
    await settle(harness);
    expect(names(harness)).toEqual(['Borscht']);

    search.value = 'zzz';
    search.dispatchEvent(new Event('input'));
    await settle(harness);
    expect(harness.routeNativeElement!.textContent).toContain(
      'None of your recipes have that name.',
    );
  });

  it('explains what to do when there are no recipes', async () => {
    const harness = await open([]);
    expect(harness.routeNativeElement!.textContent).toContain('No recipes yet');
    expect(
      harness.routeNativeElement!.querySelector('a[href="/my-recipes/new"]'),
    ).not.toBeNull();
  });

  // The old app deleted both recipes here: a cancelled dialog left its handler behind.
  it('deletes only the recipe confirmed, after an earlier cancel', async () => {
    const harness = await open();
    const deleteButtons = () =>
      harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>(
        '.actions button',
      );

    deleteButtons()[0].click(); // Apple pie
    await settle(harness);
    expect(
      document.querySelector('zk-confirm-dialog h2')?.textContent,
    ).toContain('Delete Apple pie?');
    // The button stays focusable, so focus can return to it.
    expect(deleteButtons()[0].disabled).toBe(false);
    dialogButton('Cancel').click();
    await settle(harness);

    deleteButtons()[1].click(); // Borscht
    await settle(harness);
    dialogButton('Delete').click();
    await settle(harness);
    await settle(harness);

    expect(api.delete).toHaveBeenCalledTimes(1);
    expect(api.delete).toHaveBeenCalledWith('b');
    expect(names(harness)).toEqual(['Apple pie']);
  });

  it('keeps saying that the server is waking up while a cut-off request is repeated', async () => {
    vi.useFakeTimers();
    try {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          provideHttpClient(),
          provideHttpClientTesting(),
          provideFakeAuth({ sub: 'auth0|ana' }),
          provideFakeMealDb(),
        ],
      });
      TestBed.inject(I18nService).setLanguage('en');
      const http = TestBed.inject(HttpTestingController);
      const url = `${environment.myRecipesBaseUrl}/v1/my-recipes`;
      const fixture = TestBed.createComponent(MyRecipesPage);
      const page = fixture.nativeElement as HTMLElement;
      const pass = async (ms: number) => {
        await vi.advanceTimersByTimeAsync(ms);
        fixture.detectChanges();
      };

      await pass(51_000);
      expect(page.textContent).toContain('The server is waking up');
      http.expectOne(url).error(new ProgressEvent('error'), { status: 0 });
      await pass(1);
      expect(page.textContent).toContain('The server is waking up');
      expect(page.querySelector('zk-error-state')).toBeNull();

      await pass(RETRY_PAUSE_MS);
      http.expectOne(url).flush({
        items: [summary(myRecipe('a', 'Apple pie'))],
        nextCursor: null,
      });
      await pass(1);
      expect(page.querySelector('.name')?.textContent).toContain('Apple pie');
      expect(page.textContent).not.toContain('The server is waking up');
    } finally {
      vi.useRealTimers();
    }
  });
});
