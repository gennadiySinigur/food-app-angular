import { CanDeactivateFn } from '@angular/router';

/** A page that may hold unsaved changes. */
export interface LeavablePage {
  canLeave(): boolean | Promise<boolean>;
}

/**
 * Asks the page before the router leaves it. Kept apart from the form so the
 * routes don't pull the form into the first download.
 */
export const confirmLeave: CanDeactivateFn<LeavablePage> = (page) =>
  page.canLeave();
