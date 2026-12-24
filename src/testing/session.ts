import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { EnvironmentProviders, Provider } from '@angular/core';
import {
  Auth0ClientService,
  authHttpInterceptorFn,
  provideAuth0,
} from '@auth0/auth0-angular';

import { environment } from '../environments/environment';

/** The part of Auth0's client that the Angular SDK calls in these tests. */
export interface FakeAuth0Client {
  user: { sub: string; name?: string } | null;
  getTokenSilently: ReturnType<typeof vi.fn>;
  loginWithRedirect: ReturnType<typeof vi.fn>;
}

/** Someone signed in, with a token that works until a test says otherwise. */
export function fakeAuth0Client(
  user: FakeAuth0Client['user'] = { sub: 'auth0|ana', name: 'Ana' },
): FakeAuth0Client {
  return {
    user,
    getTokenSilently: vi.fn(async () => 'token'),
    loginWithRedirect: vi.fn(async () => undefined),
  };
}

/** Fails like the SDK when neither the refresh token nor Auth0's cookie is good. */
export function endSession(client: FakeAuth0Client, code = 'login_required') {
  client.user = null;
  client.getTokenSilently.mockImplementation(async () => {
    throw Object.assign(new Error('Login required'), { error: code });
  });
}

/**
 * The real Auth0 Angular SDK and its interceptor over a fake client, with
 * food-api played by HttpTestingController.
 */
export function provideSession(
  client: FakeAuth0Client,
): (Provider | EnvironmentProviders)[] {
  return [
    provideAuth0({
      domain: 'example.auth0.com',
      clientId: 'test',
      httpInterceptor: { allowedList: [`${environment.myRecipesBaseUrl}/*`] },
    }),
    {
      provide: Auth0ClientService,
      useValue: {
        checkSession: async () => undefined,
        isAuthenticated: async () => client.user !== null,
        getUser: async () => client.user ?? undefined,
        getTokenSilently: client.getTokenSilently,
        loginWithRedirect: client.loginWithRedirect,
      },
    },
    provideHttpClient(withInterceptors([authHttpInterceptorFn])),
    provideHttpClientTesting(),
  ];
}
