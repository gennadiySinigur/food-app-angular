import { Provider } from '@angular/core';
import { AuthService } from '@auth0/auth0-angular';
import { BehaviorSubject, Subject, of } from 'rxjs';

export interface FakeUser {
  sub?: string;
  name?: string;
  email?: string;
  picture?: string;
}

/** A stand-in for Auth0's AuthService in unit tests. */
/** Lets a test send the errors Auth0 reports after a failed sign-in. */
export const fakeAuthErrors = new Subject<Error>();

export function provideFakeAuth(user: FakeUser | null = null): Provider {
  const user$ = new BehaviorSubject<FakeUser | null>(user);
  return {
    provide: AuthService,
    useValue: {
      user$,
      isAuthenticated$: new BehaviorSubject(user !== null),
      isLoading$: new BehaviorSubject(false),
      error$: fakeAuthErrors.asObservable(),
      loginWithRedirect: vi.fn(() => of(undefined)),
      logout: vi.fn(),
    },
  };
}
