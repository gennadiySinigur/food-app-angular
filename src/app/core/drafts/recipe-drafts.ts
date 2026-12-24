import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

import type { RecipeInput } from '../models/recipe';

const PREFIX = 'zk.draft.';
const CREATE_KEY = 'zk.createKey';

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

  /**
   * The key for creating the new recipe being drafted. It stays the same
   * across retries and reloads until the recipe is saved, so a save that
   * timed out but reached the server can't create a second copy.
   */
  createKey(): string {
    try {
      const existing = this.storage?.getItem(CREATE_KEY);
      if (existing) {
        return existing;
      }
    } catch {
      // Fall through to a fresh key.
    }
    const key = crypto.randomUUID();
    try {
      this.storage?.setItem(CREATE_KEY, key);
    } catch {
      // Without storage the key still covers retries on this page.
    }
    return key;
  }

  clearCreateKey(): void {
    try {
      this.storage?.removeItem(CREATE_KEY);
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
