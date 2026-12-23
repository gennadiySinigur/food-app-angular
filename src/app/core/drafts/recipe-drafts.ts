import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

import type { RecipeInput } from '../models/recipe';

const PREFIX = 'zk.draft.';

export interface RecipeDraft {
  recipe: RecipeInput;
  savedAt: number;
}

function isDraft(value: unknown): value is RecipeDraft {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const draft = value as Partial<RecipeDraft>;
  const recipe = draft.recipe as Partial<RecipeInput> | undefined;
  return (
    typeof draft.savedAt === 'number' &&
    !!recipe &&
    typeof recipe.title === 'string' &&
    Array.isArray(recipe.ingredients) &&
    Array.isArray(recipe.steps)
  );
}

/**
 * Unsaved recipe forms, kept in this browser so a closed tab or a lost
 * connection doesn't lose the user's typing. One draft for a new recipe,
 * one per recipe being edited.
 */
@Injectable({ providedIn: 'root' })
export class RecipeDrafts {
  private readonly storage = this.open();

  load(key: string): RecipeDraft | null {
    try {
      const raw = this.storage?.getItem(PREFIX + key);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      return isDraft(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  save(key: string, recipe: RecipeInput): void {
    try {
      this.storage?.setItem(
        PREFIX + key,
        JSON.stringify({ recipe, savedAt: Date.now() } satisfies RecipeDraft),
      );
    } catch {
      // Storage full or blocked: the form still works, only without a draft.
    }
  }

  clear(key: string): void {
    try {
      this.storage?.removeItem(PREFIX + key);
    } catch {
      // Nothing to clear.
    }
  }

  private open(): Storage | null {
    try {
      return inject(DOCUMENT).defaultView?.localStorage ?? null;
    } catch {
      return null;
    }
  }
}
