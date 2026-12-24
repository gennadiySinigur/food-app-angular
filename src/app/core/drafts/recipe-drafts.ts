import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

import type { RecipeInput } from '../models/recipe';

const PREFIX = 'zk.draft.';

export interface RecipeDraft {
  recipe: RecipeInput;
  savedAt: number;
  /** Sent with the first attempt to create this recipe; absent before it. */
  createKey?: string;
}

function isDraft(value: unknown): value is RecipeDraft {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const draft = value as Partial<RecipeDraft>;
  const recipe = draft.recipe as Partial<RecipeInput> | undefined;
  return (
    typeof draft.savedAt === 'number' &&
    (draft.createKey === undefined || typeof draft.createKey === 'string') &&
    !!recipe &&
    typeof recipe.title === 'string' &&
    Array.isArray(recipe.ingredients) &&
    Array.isArray(recipe.steps)
  );
}

function parse(raw: string | null | undefined): RecipeDraft | null {
  const parsed: unknown = raw ? JSON.parse(raw) : null;
  return isDraft(parsed) ? parsed : null;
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
      return parse(this.storage?.getItem(PREFIX + key));
    } catch {
      return null;
    }
  }

  save(key: string, recipe: RecipeInput, createKey?: string): void {
    try {
      this.storage?.setItem(
        PREFIX + key,
        JSON.stringify({
          recipe,
          savedAt: Date.now(),
          createKey,
        } satisfies RecipeDraft),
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

  /** The draft another tab just removed by saving or discarding it, if any. */
  removedElsewhere(key: string, event: StorageEvent): RecipeDraft | null {
    if (event.key !== PREFIX + key || event.newValue !== null) {
      return null;
    }
    try {
      return parse(event.oldValue);
    } catch {
      return null;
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
