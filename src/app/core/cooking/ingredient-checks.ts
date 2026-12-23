import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

const STORAGE_KEY = 'zk.checks';
/** Only the most recent recipes keep their ticks. */
const MAX_RECIPES = 20;

type Checks = Readonly<Record<string, readonly number[]>>;

function isChecks(value: unknown): value is Checks {
  return (
    !!value &&
    typeof value === 'object' &&
    Object.values(value).every(
      (list) =>
        Array.isArray(list) && list.every((n) => Number.isInteger(n) && n >= 0),
    )
  );
}

/**
 * Which ingredients the cook has ticked, per recipe. The recipe page and
 * cooking mode share it, so ticks survive moving between them and a reload
 * of the tab. Kept in sessionStorage: a new visit starts with nothing ticked.
 *
 * Keys are `meal:<id>` for TheMealDB recipes and `mine:<id>` for own ones.
 */
@Injectable({ providedIn: 'root' })
export class IngredientChecks {
  private readonly storage = this.open();
  private readonly state = signal<Checks>(this.read());

  /** Ticked ingredient indexes for one recipe. Reactive. */
  checked(key: string): ReadonlySet<number> {
    return new Set(this.state()[key] ?? []);
  }

  toggle(key: string, index: number): void {
    const current = new Set(this.state()[key] ?? []);
    if (current.has(index)) {
      current.delete(index);
    } else {
      current.add(index);
    }
    this.write(
      key,
      [...current].sort((a, b) => a - b),
    );
  }

  clear(key: string): void {
    this.write(key, []);
  }

  private write(key: string, list: number[]): void {
    const next: Record<string, readonly number[]> = { ...this.state() };
    delete next[key];
    if (list.length) {
      next[key] = list;
    }
    // Newest last; drop the oldest past the limit.
    const keys = Object.keys(next);
    for (const old of keys.slice(0, Math.max(0, keys.length - MAX_RECIPES))) {
      delete next[old];
    }
    this.state.set(next);
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage full or blocked: ticks still work until the tab is reloaded.
    }
  }

  private read(): Checks {
    try {
      const raw = this.storage?.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : {};
      return isChecks(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  private open(): Storage | null {
    try {
      return inject(DOCUMENT).defaultView?.sessionStorage ?? null;
    } catch {
      return null;
    }
  }
}
