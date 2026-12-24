import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

import type { RecipeInput } from '../models/recipe';

const PREFIX = 'zk.user-draft.';
/** Drafts from before they had an owner. */
const OLD_PREFIX = 'zk.draft.';

/** What a save of the form tells food-api, besides the recipe itself. */
export interface SaveBase {
  /** The version of the stored recipe that this text started from; 0 for a new one. */
  version?: number;
  /**
   * Tells food-api that a repeated create is the same recipe, so a save that
   * timed out but reached the server can't make a second copy. Made by the
   * first attempt; reused for another recipe, it would overwrite this one.
   */
  createKey?: string;
  /**
   * What was sent from `version` with no answer that it was saved. If the
   * stored recipe turns out to be one of these, nobody else edited it: that
   * save did arrive and only its answer was lost.
   */
  sent?: RecipeInput[];
}

export interface RecipeDraft extends SaveBase {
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
    (draft.createKey === undefined || typeof draft.createKey === 'string') &&
    (draft.version === undefined || typeof draft.version === 'number') &&
    (draft.sent === undefined || Array.isArray(draft.sent)) &&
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
 * connection doesn't lose the user's typing. Each user has one draft for a new
 * recipe and one per recipe being edited. They stay after a logout, for the
 * next time that user logs in, and the site never shows them to anyone else.
 */
@Injectable({ providedIn: 'root' })
export class RecipeDrafts {
  private readonly storage = this.open();

  constructor() {
    this.removeOld();
  }

  /** Names a draft: `user` is Auth0's id (sub), `recipeId` is absent for a new recipe. */
  key(user: string, recipeId?: string): string {
    return `${user}.${recipeId ? `edit:${recipeId}` : 'new'}`;
  }

  load(key: string): RecipeDraft | null {
    try {
      return parse(this.storage?.getItem(PREFIX + key));
    } catch {
      return null;
    }
  }

  save(key: string, recipe: RecipeInput, base: SaveBase): void {
    try {
      this.storage?.setItem(
        PREFIX + key,
        JSON.stringify({
          ...base,
          recipe,
          savedAt: Date.now(),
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

  /** Nobody can tell whose they are, so they can't be shown to anyone. */
  private removeOld(): void {
    try {
      const { storage } = this;
      for (const name of Object.keys(storage ?? {})) {
        if (name.startsWith(OLD_PREFIX)) {
          storage?.removeItem(name);
        }
      }
    } catch {
      // Storage blocked: nothing to remove.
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
