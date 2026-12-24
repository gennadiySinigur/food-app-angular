import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService, AuthenticationError } from '@auth0/auth0-angular';

import { fakeAuthErrors, provideFakeAuth } from '../../testing/auth';
import { I18nService } from '../core/i18n/i18n.service';
import { AppShell } from './app-shell';

describe('AppShell', () => {
  beforeEach(() => localStorage.clear());

  async function render(user: Parameters<typeof provideFakeAuth>[0] = null) {
    TestBed.configureTestingModule({
      imports: [AppShell],
      providers: [provideRouter([]), provideFakeAuth(user)],
    });
    TestBed.inject(I18nService).setLanguage('en');
    const fixture = TestBed.createComponent(AppShell);
    await fixture.whenStable();
    return fixture;
  }

  it('shows the main navigation in the header and the tab bar', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    const navs = el.querySelectorAll('nav[aria-label="Main"]');
    expect(navs.length).toBe(2);
    expect(el.querySelector('.header')?.textContent).toContain('My recipes');
    expect(
      Array.from(el.querySelectorAll('.tab-label')).map((t) =>
        t.textContent?.trim(),
      ),
    ).toEqual(['Discover', 'Search', 'Add', 'My recipes']);
  });

  it('switches language without a reload', async () => {
    const fixture = await render();
    const select = (fixture.nativeElement as HTMLElement).querySelector(
      'select',
    ) as HTMLSelectElement;
    select.value = 'ro';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.tab-label')?.textContent?.trim()).toBe(
      'Descoperă',
    );
    expect(document.documentElement.lang).toBe('ro');
  });

  it('logs in through Auth0 when signed out', async () => {
    const fixture = await render();
    const login = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Log in'));
    login?.click();
    expect(TestBed.inject(AuthService).loginWithRedirect).toHaveBeenCalled();
  });

  it('shows the profile button when signed in', async () => {
    const el = (await render({ name: 'Ana Popescu' }))
      .nativeElement as HTMLElement;
    expect(el.querySelector('button[aria-label="Profile"]')).not.toBeNull();
    expect(el.textContent).not.toContain('Log in');
  });

  it('says so when Auth0 rejects the sign-in', async () => {
    const fixture = await render();
    fakeAuthErrors.next(
      Object.assign(new Error('Client is not authorized'), {
        error: 'invalid_request',
      }),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')
        ?.textContent,
    ).toContain('couldn’t sign you in');
  });

  // The page that needed the session asks to log in again.
  it.each(['login_required', 'consent_required', 'invalid_grant'])(
    'stays quiet when there is no session (%s)',
    async (error) => {
      const fixture = await render();
      fakeAuthErrors.next(Object.assign(new Error('No token'), { error }));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(
        (fixture.nativeElement as HTMLElement).querySelector('.toast'),
      ).toBeNull();
    },
  );

  it('says so when Auth0 refuses the login the user just made', async () => {
    const fixture = await render();
    fakeAuthErrors.next(
      new AuthenticationError('consent_required', 'Consent required', 'state'),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.toast'),
    ).not.toBeNull();
  });

  it('hides the header, footer and tab bar on bare pages', async () => {
    TestBed.configureTestingModule({
      imports: [AppShell],
      providers: [
        provideRouter([
          { path: '', children: [] },
          { path: 'cook', data: { bare: true }, children: [] },
        ]),
        provideFakeAuth(null),
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
    const fixture = TestBed.createComponent(AppShell);
    const router = TestBed.inject(Router);
    const el = fixture.nativeElement as HTMLElement;

    await router.navigateByUrl('/cook');
    await fixture.whenStable();
    expect(el.querySelector('.header')).toBeNull();
    expect(el.querySelector('.tabbar')).toBeNull();
    expect(el.querySelector('.footer')).toBeNull();
    expect(el.querySelector('main')).not.toBeNull();

    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(el.querySelector('.header')).not.toBeNull();
  });
});
