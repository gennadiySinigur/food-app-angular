import { HttpErrorResponse } from '@angular/common/http';

import { myRecipe, problem } from '../../../testing/my-recipes';
import { errorCode, recipeNotFound, violations } from './api-error';
import { editedElsewhere } from './my-recipes.service';

const bare = (status: number, error?: unknown) =>
  new HttpErrorResponse({ status, error });

describe('errors of food-api', () => {
  it('have a code, and nothing else has', () => {
    expect(errorCode(problem(404, 'recipe_not_found'))).toBe(
      'recipe_not_found',
    );
    expect(errorCode(bare(404))).toBeNull();
    expect(errorCode(bare(502, '<html>Bad gateway</html>'))).toBeNull();
    // Vercel's own errors, and a dropped connection.
    expect(errorCode(bare(404, { error: { code: '404' } }))).toBeNull();
    expect(errorCode(bare(0, new ProgressEvent('error')))).toBeNull();
    expect(errorCode(new Error('boom'))).toBeNull();
  });

  it('tell an unknown recipe from a wrong address', () => {
    expect(recipeNotFound(problem(404, 'recipe_not_found'))).toBe(true);
    expect(recipeNotFound(problem(404, 'not_found'))).toBe(false);
    expect(recipeNotFound(bare(404))).toBe(true);
    expect(recipeNotFound(bare(500))).toBe(false);
  });

  it('tell an edit elsewhere from other conflicts', () => {
    const current = myRecipe('7', 'Soup');
    expect(editedElsewhere(problem(409, 'recipe_changed', { current }))).toBe(
      current,
    );
    expect(editedElsewhere(problem(409, 'conflict', { current }))).toBeNull();
    expect(editedElsewhere(bare(409, { current }))).toBe(current);
    expect(editedElsewhere(bare(409))).toBeNull();
  });

  it('list the fields to correct only for an invalid recipe', () => {
    const wrong = [{ field: 'title', code: 'required' }];
    expect(
      violations(problem(400, 'recipe_invalid', { violations: wrong })),
    ).toEqual(wrong);
    expect(violations(problem(400, 'recipe_invalid'))).toEqual([]);
    expect(violations(problem(400, 'body_unreadable'))).toEqual([]);
    expect(violations(bare(400, { errors: { title: 'blank' } }))).toEqual([]);
  });
});
