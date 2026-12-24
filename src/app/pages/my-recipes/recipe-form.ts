import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '@auth0/auth0-angular';
import { map } from 'rxjs';

import { MealDbService } from '../../core/api/meal-db.service';
import { MyRecipesService } from '../../core/api/my-recipes.service';
import { slowStart } from '../../core/api/slow-start';
import { Login } from '../../core/auth/login';
import { sessionEnded } from '../../core/auth/session';
import { RecipeDrafts } from '../../core/drafts/recipe-drafts';
import { I18nService } from '../../core/i18n/i18n.service';
import type { MyRecipe, RecipeInput } from '../../core/models/recipe';
import { Button } from '../../ui/button';
import { ConfirmService } from '../../ui/dialog';
import { Field, Input } from '../../ui/field';
import { Icon } from '../../ui/icon';
import { Skeleton } from '../../ui/skeleton';
import { EmptyState } from '../../ui/states';
import { ToastService } from '../../ui/toast';
import type { LeavablePage } from './confirm-leave';
import { LoadError } from './load-error';

interface IngredientRow {
  key: number;
  name: string;
  measure: string;
}

interface StepRow {
  key: number;
  text: string;
}

const PHOTO_PATTERN = /^https?:\/\/\S+$/i;
const DRAFT_DELAY_MS = 400;

let nextKey = 1;
const ingredientRow = (name = '', measure = ''): IngredientRow => ({
  key: nextKey++,
  name,
  measure,
});
const stepRow = (text = ''): StepRow => ({ key: nextKey++, text });

/** The recipe as food-api would store it: trimmed, empty rows left out. */
export function toRecipeInput(form: {
  title: string;
  category: string;
  imageAddress: string;
  ingredients: readonly IngredientRow[];
  steps: readonly StepRow[];
}): RecipeInput {
  return {
    title: form.title.trim(),
    category: form.category.trim() || null,
    imageAddress: form.imageAddress.trim() || null,
    ingredients: form.ingredients
      .filter((row) => row.name.trim())
      .map((row) => ({
        name: row.name.trim(),
        measure: row.measure.trim() || null,
      })),
    steps: form.steps.map((row) => row.text.trim()).filter(Boolean),
  };
}

const EMPTY: RecipeInput = {
  title: '',
  category: null,
  imageAddress: null,
  ingredients: [],
  steps: [],
};

/** Create and edit share this form. Without an id it makes a new recipe. */
@Component({
  selector: 'zk-recipe-form-page',
  imports: [
    RouterLink,
    Button,
    Field,
    Icon,
    Input,
    Skeleton,
    EmptyState,
    LoadError,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recipe-form.html',
  styleUrl: './recipe-form.scss',
  host: {
    '(window:beforeunload)': 'onBeforeUnload($event)',
    '(window:storage)': 'onStorage($event)',
    // Back from the login page without logging in.
    '(window:pageshow)': 'leaving = false',
  },
})
export default class RecipeFormPage implements LeavablePage {
  private readonly api = inject(MyRecipesService);
  private readonly mealDb = inject(MealDbService);
  private readonly drafts = inject(RecipeDrafts);
  private readonly login = inject(Login);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  protected readonly i18n = inject(I18nService);

  /** Route parameter; absent on /my-recipes/new. */
  readonly id = input<string>();

  protected readonly isEdit = computed(() => !!this.id());
  /** The signed-in user's id; null when nobody is, undefined until that is known. */
  private readonly user = toSignal(
    inject(AuthService).user$.pipe(map((user) => user?.sub ?? null)),
  );
  /**
   * Whose recipe this is. Set once, when the form opens: a session that ends
   * meanwhile must not cut the form off from its draft.
   */
  private readonly owner = signal('');
  private readonly draftKey = computed(() =>
    this.drafts.key(this.owner(), this.id()),
  );

  protected readonly existing = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.get(params),
  });
  protected readonly slow = slowStart(this.existing.isLoading);
  protected readonly notFound = computed(() => {
    const error = this.existing.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  protected readonly categories = rxResource({
    stream: () =>
      this.mealDb.categories().pipe(map((cs) => cs.map((c) => c.strCategory))),
  });

  // Form state
  protected readonly title = signal('');
  protected readonly category = signal('');
  protected readonly imageAddress = signal('');
  protected readonly ingredients = signal<IngredientRow[]>([ingredientRow()]);
  protected readonly steps = signal<StepRow[]>([stepRow()]);

  protected readonly ready = signal(false);
  protected readonly loadError = computed(() => {
    // Opened after the session ended: say so now, not after the typing.
    const signedOut = !this.ready() && this.user() === null;
    return (
      this.existing.error() ?? (signedOut ? { error: 'login_required' } : null)
    );
  });
  protected readonly titleTouched = signal(false);
  protected readonly photoTouched = signal(false);
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  /** The last save was refused because the session has ended. */
  protected readonly loginNeeded = signal(false);
  /** A save that takes long is usually the free server waking up. */
  protected readonly slowSave = slowStart(this.saving);
  protected readonly draftRestored = signal(false);
  protected readonly draftSaved = signal(false);
  /** What the form held when it opened or was last saved, to tell if anything changed. */
  private readonly baseline = signal(JSON.stringify(EMPTY));
  protected leaving = false;
  /**
   * Tells food-api that a repeated create is the same recipe, so a save that
   * timed out but reached the server can't make a second copy. It belongs to
   * the recipe in this form: made by the first attempt, kept with the draft,
   * and dropped with it. Reused for another recipe, it would overwrite this one.
   */
  private createKey: string | undefined;

  protected readonly value = computed(() =>
    toRecipeInput({
      title: this.title(),
      category: this.category(),
      imageAddress: this.imageAddress(),
      ingredients: this.ingredients(),
      steps: this.steps(),
    }),
  );
  protected readonly dirty = computed(
    () => this.ready() && JSON.stringify(this.value()) !== this.baseline(),
  );

  protected readonly categoryOptions = computed(() => {
    const list = this.categories.hasValue() ? [...this.categories.value()] : [];
    const current = this.category();
    if (current && !list.includes(current)) {
      list.push(current);
    }
    return list.map((key) => ({
      key,
      label: this.i18n.term('categories', key),
    }));
  });

  // Validation
  protected readonly titleInvalid = computed(() => !this.title().trim());
  protected readonly photoInvalid = computed(() => {
    const url = this.imageAddress().trim();
    return !!url && !PHOTO_PATTERN.test(url);
  });
  protected readonly ingredientsInvalid = computed(
    () => this.value().ingredients.length === 0,
  );
  protected readonly stepsInvalid = computed(
    () => this.value().steps.length === 0,
  );
  protected readonly titleError = computed(() =>
    this.titleInvalid() && (this.titleTouched() || this.submitted())
      ? this.i18n.t('recipeForm.nameError')
      : null,
  );
  protected readonly photoError = computed(() =>
    this.photoInvalid() && (this.photoTouched() || this.submitted())
      ? this.i18n.t('recipeForm.photoError')
      : null,
  );

  protected readonly photoFailed = linkedSignal({
    source: () => this.imageAddress(),
    computation: () => false,
  });
  protected readonly preview = computed(() => {
    const url = this.imageAddress().trim();
    return url && PHOTO_PATTERN.test(url) && !this.photoFailed() ? url : null;
  });

  constructor() {
    // Fill the form once: from the server (edit) or empty (new), then a draft on top.
    effect(() => {
      const user = this.user();
      if (this.ready() || !user) {
        return;
      }
      const id = this.id();
      let start: RecipeInput = EMPTY;
      if (id) {
        if (!this.existing.hasValue()) {
          return;
        }
        start = fromRecipe(this.existing.value());
      }
      untracked(() => this.start(user, start));
    });

    // Keep a draft of unsaved changes in this browser.
    effect((onCleanup) => {
      if (!this.ready()) {
        return;
      }
      const value = this.value();
      const dirty = this.dirty();
      const key = this.draftKey();
      if (!dirty) {
        // Emptied or discarded: what is typed next is another recipe.
        this.createKey = undefined;
      }
      const timer = setTimeout(() => {
        if (dirty) {
          this.drafts.save(key, value, this.createKey);
          this.draftSaved.set(true);
        } else {
          this.drafts.clear(key);
          this.draftSaved.set(false);
        }
      }, DRAFT_DELAY_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  private start(user: string, saved: RecipeInput): void {
    this.owner.set(user);
    this.fill(saved);
    // Compare in the same normalised shape the form produces.
    const baseline = JSON.stringify(this.value());
    this.baseline.set(baseline);
    const draft = this.drafts.load(this.draftKey());
    if (draft && JSON.stringify(draft.recipe) !== baseline) {
      this.fill(draft.recipe);
      this.createKey = draft.createKey;
      this.draftRestored.set(true);
    }
    this.ready.set(true);
  }

  private fill(recipe: RecipeInput): void {
    this.title.set(recipe.title);
    this.category.set(recipe.category ?? '');
    this.imageAddress.set(recipe.imageAddress ?? '');
    this.ingredients.set(
      recipe.ingredients.length
        ? recipe.ingredients.map((i) => ingredientRow(i.name, i.measure ?? ''))
        : [ingredientRow()],
    );
    this.steps.set(
      recipe.steps.length ? recipe.steps.map((s) => stepRow(s)) : [stepRow()],
    );
  }

  protected discardDraft(): void {
    this.drafts.clear(this.draftKey());
    this.fill(JSON.parse(this.baseline()) as RecipeInput);
    this.draftRestored.set(false);
    this.submitted.set(false);
    this.titleTouched.set(false);
    this.photoTouched.set(false);
  }

  // Ingredient rows
  protected setIngredient(
    key: number,
    field: 'name' | 'measure',
    event: Event,
  ): void {
    const value = (event.target as HTMLInputElement).value;
    this.ingredients.update((rows) =>
      rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  }

  protected ingredientEnter(index: number, event: Event): void {
    event.preventDefault();
    const row = ingredientRow();
    this.ingredients.update((rows) => [
      ...rows.slice(0, index + 1),
      row,
      ...rows.slice(index + 1),
    ]);
    this.focus(`ing-name-${row.key}`);
  }

  protected addIngredient(): void {
    const row = ingredientRow();
    this.ingredients.update((rows) => [...rows, row]);
    this.focus(`ing-name-${row.key}`);
  }

  protected moveIngredientUp(index: number): void {
    const rows = this.ingredients();
    if (index < 1) {
      return;
    }
    this.ingredients.set(swap(rows, index));
    const moved = rows[index];
    this.focus(
      index - 1 === 0 ? `ing-name-${moved.key}` : `ing-up-${moved.key}`,
    );
  }

  protected removeIngredient(index: number): void {
    const rows = this.ingredients();
    if (rows.length < 2) {
      return;
    }
    const next = rows.filter((_, i) => i !== index);
    this.ingredients.set(next);
    this.focus(`ing-name-${next[Math.max(0, index - 1)].key}`);
  }

  // Step rows
  protected setStep(key: number, event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.steps.update((rows) =>
      rows.map((row) => (row.key === key ? { ...row, text: value } : row)),
    );
  }

  protected addStep(): void {
    const row = stepRow();
    this.steps.update((rows) => [...rows, row]);
    this.focus(`step-${row.key}`);
  }

  protected moveStepUp(index: number): void {
    const rows = this.steps();
    if (index < 1) {
      return;
    }
    this.steps.set(swap(rows, index));
    const moved = rows[index];
    this.focus(index - 1 === 0 ? `step-${moved.key}` : `step-up-${moved.key}`);
  }

  protected removeStep(index: number): void {
    const rows = this.steps();
    if (rows.length < 2) {
      return;
    }
    const next = rows.filter((_, i) => i !== index);
    this.steps.set(next);
    this.focus(`step-${next[Math.max(0, index - 1)].key}`);
  }

  protected text(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  // Saving
  protected async save(): Promise<void> {
    if (this.saving()) {
      return;
    }
    this.submitted.set(true);
    const firstError = this.titleInvalid()
      ? 'recipe-title'
      : this.photoInvalid()
        ? 'recipe-photo'
        : this.ingredientsInvalid()
          ? `ing-name-${this.ingredients()[0].key}`
          : this.stepsInvalid()
            ? `step-${this.steps()[0].key}`
            : null;
    if (firstError) {
      this.focus(firstError);
      return;
    }

    const value = this.value();
    const id = this.id();
    this.saving.set(true);
    this.loginNeeded.set(false);
    if (!id) {
      // Stored before sending, so closing the page mid-save keeps the key.
      this.createKey ??= crypto.randomUUID();
      this.drafts.save(this.draftKey(), value, this.createKey);
    }
    const request = id
      ? this.api.update(id, value)
      : this.api.create(value, this.createKey);
    request.subscribe({
      next: (saved) => {
        this.drafts.clear(this.draftKey());
        this.baseline.set(JSON.stringify(value));
        this.leaving = true;
        this.toasts.success(this.i18n.t('recipeForm.saved'));
        void this.router.navigate(['/my-recipes', saved.id], {
          replaceUrl: !id,
        });
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (sessionEnded(error)) {
          this.loginNeeded.set(true);
        } else {
          this.toasts.error(this.i18n.t('recipeForm.saveFailed'));
        }
      },
    });
  }

  /** The draft brings the form back after the login. */
  protected logIn(): void {
    if (this.dirty()) {
      this.drafts.save(this.draftKey(), this.value(), this.createKey);
    }
    this.leaving = true;
    void this.login.open();
  }

  /** Asked by the router before leaving the page. */
  async canLeave(): Promise<boolean> {
    if (this.leaving || !this.dirty()) {
      return true;
    }
    return this.confirm.confirm({
      title: this.i18n.t('recipeForm.leaveTitle'),
      message: this.i18n.t('recipeForm.leaveText'),
      confirmLabel: this.i18n.t('recipeForm.leave'),
      cancelLabel: this.i18n.t('recipeForm.stay'),
    });
  }

  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (!this.leaving && this.dirty()) {
      event.preventDefault();
    }
  }

  /** Another tab saved or discarded the draft this form was restored from. */
  protected onStorage(event: StorageEvent): void {
    const removed = this.drafts.removedElsewhere(this.draftKey(), event);
    if (removed && removed.createKey === this.createKey) {
      this.createKey = undefined;
    }
  }

  private focus(id: string): void {
    afterNextRender(
      () => {
        const el = document.getElementById(id);
        el?.focus();
        el?.scrollIntoView({ block: 'nearest' });
      },
      { injector: this.injector },
    );
  }
}

function swap<T>(rows: readonly T[], index: number): T[] {
  const next = rows.slice();
  [next[index - 1], next[index]] = [next[index], next[index - 1]];
  return next;
}

function fromRecipe(recipe: MyRecipe): RecipeInput {
  return {
    title: recipe.title ?? '',
    category: recipe.category ?? null,
    imageAddress: recipe.imageAddress ?? null,
    ingredients: (recipe.ingredients ?? []).map((i) => ({
      name: i.name,
      measure: i.measure ?? null,
    })),
    steps: recipe.steps ?? [],
  };
}
