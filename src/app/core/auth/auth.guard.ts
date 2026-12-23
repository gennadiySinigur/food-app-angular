import { authGuardFn } from '@auth0/auth0-angular';

/**
 * Pages that need a signed-in user. Not signed in: Auth0's login opens,
 * then the user comes back to the page they asked for.
 */
export const requireLogin = authGuardFn;
