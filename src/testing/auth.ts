import { Provider } from '@angular/core';
import { AuthService } from '@auth0/auth0-angular';
import { BehaviorSubject } from 'rxjs';

export interface FakeUser {
  name?: string;
  email?: string;
  picture?: string;
}

/** A stand-in for Auth0's AuthService in unit tests. */
export function provideFakeAuth(user: FakeUser | null = null): Provider {
  const user$ = new BehaviorSubject<FakeUser | null>(user);
  return {
    provide: AuthService,
    useValue: {
      user$,
      isAuthenticated$: new BehaviorSubject(user !== null),
      isLoading$: new BehaviorSubject(false),
      loginWithRedirect: vi.fn(),
      logout: vi.fn(),
    },
  };
}
