import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '@auth0/auth0-angular';
import { BehaviorSubject, Observable } from 'rxjs';

import { AuthGuard } from './auth.guard';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let isAuthenticated$: BehaviorSubject<boolean>;
  let loginWithRedirect: jasmine.Spy;

  beforeEach(() => {
    isAuthenticated$ = new BehaviorSubject<boolean>(false);
    loginWithRedirect = jasmine.createSpy('loginWithRedirect');

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isAuthenticated$, loginWithRedirect } }
      ]
    });
    guard = TestBed.inject(AuthGuard);
  });

  function canActivate(): boolean | undefined {
    let result: boolean | undefined;

    (guard.canActivate(
      {} as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot
    ) as Observable<boolean>).subscribe((value) => result = value);

    return result;
  }

  it('should let an authenticated user in', () => {
    isAuthenticated$.next(true);

    expect(canActivate()).toBeTrue();
    expect(loginWithRedirect).not.toHaveBeenCalled();
  });

  it('should send an anonymous user to login', () => {
    expect(canActivate()).toBeFalse();
    expect(loginWithRedirect).toHaveBeenCalledTimes(1);
  });
});
