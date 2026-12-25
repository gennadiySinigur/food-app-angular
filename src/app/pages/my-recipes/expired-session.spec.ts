import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { environment } from '../../../environments/environment';
import { provideFakeMealDb } from '../../../testing/meal-db';
import { myRecipe } from '../../../testing/my-recipes';
import {
  FakeAuth0Client,
  endSession,
  fakeAuth0Client,
  provideSession,
} from '../../../testing/session';
import { I18nService } from '../../core/i18n/i18n.service';
import MyCookPage from '../cook/my-cook';
import MyRecipePage from './my-recipe';
import MyRecipesPage from './my-recipes';
import RecipeFormPage from './recipe-form';

const base = `${environment.myRecipesBaseUrl}/v1/my-recipes`;

describe('when the session has ended', () => {
  let client: FakeAuth0Client;
  let harness: RouterTestingHarness;

  async function settle() {
    for (let i = 0; i < 3; i++) {
      harness.fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve));
    }
    harness.fixture.detectChanges();
  }

  async function open(url: string) {
    history.replaceState(null, '', url);
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await settle();
  }

  const http = () => TestBed.inject(HttpTestingController);
  const page = () => harness.routeNativeElement!;
  const button = (label: string, root: ParentNode = page()) =>
    Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent?.trim() === label,
    );
  const fill = (selector: string, value: string) => {
    const input = page().querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };

  beforeEach(() => {
    localStorage.clear();
    client = fakeAuth0Client();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: 'my-recipes', component: MyRecipesPage },
            { path: 'my-recipes/new', component: RecipeFormPage },
            { path: 'my-recipes/:id', component: MyRecipePage },
            { path: 'my-recipes/:id/edit', component: RecipeFormPage },
            { path: 'my-recipes/:id/cook', component: MyCookPage },
          ],
          withComponentInputBinding(),
        ),
        provideFakeMealDb(),
        ...provideSession(client),
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
  });

  afterEach(() => {
    http().verify();
    history.replaceState(null, '', '/');
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((el) => (el.innerHTML = ''));
    localStorage.clear();
  });

  it.each([
    ['the list', '/my-recipes'],
    ['a recipe', '/my-recipes/7'],
    ['cooking mode', '/my-recipes/7/cook?step=2'],
    ['the edit form', '/my-recipes/7/edit'],
  ])('%s asks to log in again and comes back', async (_, url) => {
    endSession(client);
    await open(url);

    expect(page().textContent).toContain('Log in again');
    expect(page().textContent).not.toContain('Check your connection');
    expect(client.getTokenSilently).toHaveBeenCalledTimes(1);

    button('Log in')!.click();
    expect(client.loginWithRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ appState: { target: url } }),
    );
  });

  it.each([
    'consent_required',
    'interaction_required',
    'mfa_required',
    'invalid_grant',
    'missing_refresh_token',
  ])('counts Auth0 answering %s', async (code) => {
    endSession(client, code);
    await open('/my-recipes');
    expect(page().textContent).toContain('Log in again');
  });

  it('counts the SDK giving no token without a reason', async () => {
    client.getTokenSilently.mockResolvedValue(undefined);
    await open('/my-recipes');
    expect(page().textContent).toContain('Log in again');
  });

  it('counts a 401 from food-api', async () => {
    await open('/my-recipes');
    http()
      .expectOne(base)
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    await settle();
    expect(page().textContent).toContain('Log in again');
  });

  it.each(['network_error', 'timeout', 'request_error'])(
    'still blames the connection when Auth0 can’t be reached (%s)',
    async (code) => {
      endSession(client, code);
      await open('/my-recipes');
      expect(page().textContent).toContain('Check your connection');
      expect(page().textContent).not.toContain('Log in again');
    },
  );

  it('keeps the form and its draft when a save is refused', async () => {
    await open('/my-recipes/new');
    fill('#recipe-title', 'Tea');
    fill('.ing-name', 'Water');
    fill('.step-text', 'Boil.');
    await settle();
    endSession(client);
    button('Save recipe')!.click();
    await settle();

    expect(page().textContent).toContain('after you log in again');
    expect(page().querySelector<HTMLInputElement>('#recipe-title')!.value).toBe(
      'Tea',
    );

    // Typed a moment before leaving, sooner than the draft is usually kept.
    fill('#recipe-title', 'Green tea');
    await settle();
    button('Log in')!.click();
    expect(client.loginWithRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ appState: { target: '/my-recipes/new' } }),
    );
    expect(localStorage.getItem('zk.user-draft.auth0|ana.new')).toContain(
      'Green tea',
    );
    // The browser must not ask whether to leave: nothing would be lost.
    const leaving = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(false);
  });

  it('asks before the typing when a new recipe is opened too late', async () => {
    endSession(client);
    await open('/my-recipes/new');
    expect(page().textContent).toContain('Log in again');
    expect(page().querySelector('form')).toBeNull();
  });

  it('asks to log in when a delete is refused, and deletes nothing', async () => {
    await open('/my-recipes');
    http()
      .expectOne(base)
      .flush({ items: [myRecipe('7', 'Pancakes')], nextCursor: null });
    await settle();
    endSession(client);
    button('Delete')!.click();
    await settle();
    button('Delete', document.querySelector('zk-confirm-dialog')!)!.click();
    await settle();

    const dialog = document.querySelector('zk-confirm-dialog')!;
    expect(dialog.textContent).toContain('Log in again');
    expect(dialog.textContent).toContain('Pancakes');
    button('Log in', dialog)!.click();
    await settle();
    expect(client.loginWithRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ appState: { target: '/my-recipes' } }),
    );
    expect(page().querySelector('.name')?.textContent).toContain('Pancakes');
  });
});
