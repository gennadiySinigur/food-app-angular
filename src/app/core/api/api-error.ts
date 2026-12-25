import { HttpErrorResponse } from '@angular/common/http';

/** A field that food-api refused in a request, and why. */
export interface Violation {
  /** A path in the request, such as `title` or `ingredients[2].name`. */
  field: string;
  /** `required`, `size` or `pattern`. food-api may add others. */
  code: string;
  /** The largest size allowed, with `size`. */
  max?: number;
}

/**
 * What happened, in food-api's own words: its errors carry a `code`. Null for
 * an error from elsewhere, or from a food-api released before the codes.
 */
export function errorCode(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse)) {
    return null;
  }
  const code = (error.error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : null;
}

/** Whether food-api has no such recipe, or it is someone else's. */
export function recipeNotFound(error: unknown): boolean {
  // food-api without codes answers this one with a bare 404.
  return hasStatus(error, 404, 'recipe_not_found');
}

/** The fields to correct, when food-api refused a recipe because of them. */
export function violations(error: unknown): Violation[] {
  if (errorCode(error) !== 'recipe_invalid') {
    return [];
  }
  const body = (error as HttpErrorResponse).error as {
    violations?: Violation[];
  };
  return body.violations ?? [];
}

/** The status, with this code if there is any. */
export function hasStatus(
  error: unknown,
  status: number,
  code: string,
): error is HttpErrorResponse {
  return (
    error instanceof HttpErrorResponse &&
    error.status === status &&
    (errorCode(error) ?? code) === code
  );
}
