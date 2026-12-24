import { HttpErrorResponse } from '@angular/common/http';
import { AuthenticationError } from '@auth0/auth0-angular';

/** Codes that mean the token can't be renewed until the user logs in again. */
const LOGIN_NEEDED: readonly unknown[] = [
  // The hidden-iframe check: no Auth0 session, or Auth0 has to ask something.
  'login_required',
  'consent_required',
  'interaction_required',
  'account_selection_required',
  // The refresh token: expired, revoked, never issued, or not enough alone.
  'invalid_grant',
  'missing_refresh_token',
  'mfa_required',
  // The Angular SDK's own code for "no token and no reason why".
  'missing_token',
];

/**
 * Whether a call to food-api failed because the user's session has ended:
 * Auth0 gave no token for it, or food-api refused the one it got. Repeating it
 * can't help, logging in does. A failure to reach Auth0 is not that.
 */
export function sessionEnded(error: unknown): boolean {
  if (error instanceof HttpErrorResponse) {
    return error.status === 401;
  }
  // A login that Auth0 itself refused comes back as this error.
  if (error instanceof AuthenticationError) {
    return false;
  }
  // Resources wrap errors that aren't Error objects, as "missing_token" isn't.
  const { error: code, cause } = (error ?? {}) as {
    error?: unknown;
    cause?: { error?: unknown };
  };
  return LOGIN_NEEDED.includes(code ?? cause?.error);
}
