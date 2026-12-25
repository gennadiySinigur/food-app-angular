import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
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

import {
  type Violation,
  recipeNotFound,
  violations,
} from '../../core/api/api-error';
import { MealDbService } from '../../core/api/meal-db.service';
import {
  MyRecipesService,
  editedElsewhere,
} from '../../core/api/my-recipes.service';
import { slowStart } from '../../core/api/slow-start';
import { Login } from '../../core/auth/login';
import { sessionEnded } from '../../core/auth/session';
import { RecipeDrafts, SaveBase } from '../../core/drafts/recipe-drafts';
import { I18nService, type TranslationKey } from '../../core/i18n/i18n.service';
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

/** What a save sent, with the rows it was made from. */
interface Sent {
  recipe: RecipeInput;
  ingredients: readonly IngredientRow[];
  steps: readonly StepRow[];
}

/** Something that food-api refused in the last save. */
interface Refusal {
  /** Id of the control to correct. */
  control: string;
  /** The list it is in: rows have no error text of their own, their list has. */
  list?: 'ingredients' | 'steps';
  message: TranslationKey;
  max?: number;
  /** Whether the form still holds what was refused. */
  holds: () => boolean;
}

/** `ingredients`, `ingredients[2]` or `ingredients[2].name`. */
const FIELD_PATTERN = /^(\w+)(?:\[(\d+)\](?:\.(\w+))?)?$/;
const PHOTO_PATTERN = /^https?:\/\/\S+$/i;
const DRAFT_DELAY_MS = 400;
/** Unanswered saves worth remembering; older ones cost storage and hardly ever matter. */
const MAX_SENT = 3;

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

/** A recipe that was never sent to food-api. */
const NEW: SaveBase = { version: 0 };
/**
 * For an edit that doesn't know what it was started from. No stored recipe has
 * this version, so food-api refuses the edit and the user picks one of the two.
 */
const UNKNOWN_VERSION = -1;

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
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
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
  /** With a draft of the deleted recipe the form opens anyway, see `gone`. */
  protected readonly notFound = computed(
    () => !this.ready() && recipeNotFound(this.existing.error()),
  );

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
    if (this.ready()) {
      return null;
    }
    // Opened after the session ended: say so now, not after the typing.
    const signedOut = this.user() === null;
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
  /** Belongs to the recipe in this form: kept with its draft and dropped with it. */
  private base: SaveBase = {};
  /**
   * The stored recipe, when it was edited elsewhere after the text in this form
   * was started. Nothing is saved until the user picks one of the two.
   */
  protected readonly conflict = signal<MyRecipe | null>(null);
  /** The recipe was deleted elsewhere, so a save makes a new one. */
  protected readonly gone = signal(false);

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
  /** What food-api refused in the last save. The form's own checks let it through. */
  private readonly refusals = signal<readonly Refusal[]>([]);
  private readonly standing = computed(() =>
    this.refusals().filter((refusal) => refusal.holds()),
  );

  protected readonly titleError = computed(() =>
    this.titleInvalid() && (this.titleTouched() || this.submitted())
      ? this.i18n.t('recipeForm.nameError')
      : this.refused('recipe-title'),
  );
  protected readonly categoryError = computed(() =>
    this.refused('recipe-category'),
  );
  protected readonly photoError = computed(() =>
    this.photoInvalid() && (this.photoTouched() || this.submitted())
      ? this.i18n.t('recipeForm.photoError')
      : this.refused('recipe-photo'),
  );
  protected readonly ingredientsMissing = computed(
    () => this.submitted() && this.ingredientsInvalid(),
  );
  protected readonly ingredientsError = computed(() =>
    this.ingredientsMissing()
      ? this.i18n.t('recipeForm.ingredientsError')
      : this.refusedIn('ingredients'),
  );
  protected readonly stepsMissing = computed(
    () => this.submitted() && this.stepsInvalid(),
  );
  protected readonly stepsError = computed(() =>
    this.stepsMissing()
      ? this.i18n.t('recipeForm.stepsError')
      : this.refusedIn('steps'),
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
      if (!this.id()) {
        untracked(() => this.start(user, null));
      } else if (this.existing.hasValue()) {
        const saved = this.existing.value();
        untracked(() => this.start(user, saved));
      } else if (this.notFound()) {
        untracked(() => this.startFromDraftOnly(user));
      }
    });

    // Keep a draft of unsaved changes in this browser.
    effect((onCleanup) => {
      if (!this.ready()) {
        return;
      }
      const value = this.value();
      const dirty = this.dirty();
      const key = this.draftKey();
      if (!dirty && this.creating()) {
        // Emptied or discarded: what is typed next is another recipe.
        this.base = NEW;
      }
      const timer = setTimeout(() => {
        if (dirty) {
          this.drafts.save(key, value, this.base);
          this.draftSaved.set(true);
        } else {
          this.drafts.clear(key);
          this.draftSaved.set(false);
        }
      }, DRAFT_DELAY_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  /** `saved` is the stored recipe, null when there is none. */
  private start(user: string, saved: MyRecipe | null): void {
    this.owner.set(user);
    this.fill(saved ? fromRecipe(saved) : EMPTY);
    // Compare in the same normalised shape the form produces.
    const baseline = JSON.stringify(this.value());
    this.baseline.set(baseline);
    this.base = saved ? { version: saved.version } : NEW;
    const draft = this.drafts.load(this.draftKey());
    if (draft && JSON.stringify(draft.recipe) !== baseline) {
      const { version, createKey, sent } = draft;
      this.fill(draft.recipe);
      if (!saved) {
        this.base = { version: version ?? 0, createKey, sent };
      } else if (version === saved.version) {
        this.base = { version, sent };
      } else if (!wasSent(saved, sent)) {
        // Also a draft from before versions: it can't tell what it started from.
        this.base = { version, sent };
        this.conflict.set(saved);
      }
      this.draftRestored.set(!this.conflict());
    }
    this.ready.set(true);
  }

  /** The recipe is gone. A draft of it is all that's left, so don't hide it. */
  private startFromDraftOnly(user: string): void {
    const draft = this.drafts.load(this.drafts.key(user, this.id()));
    if (!draft) {
      return;
    }
    this.gone.set(true);
    this.start(user, null);
    if (!draft.createKey) {
      // Its version was the deleted recipe's.
      this.base = NEW;
    }
    this.draftRestored.set(false);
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

  /** Whether a save makes a new recipe. */
  private creating(): boolean {
    return !this.id() || this.gone();
  }

  /** Replaces the other version with the text in the form. */
  protected keepMine(): void {
    const other = this.conflict();
    if (other) {
      this.base = { ...this.base, version: other.version, sent: [] };
      this.conflict.set(null);
      this.save();
    }
  }

  /** Drops the text in the form for the other version. */
  protected keepOther(): void {
    const other = this.conflict();
    if (!other) {
      return;
    }
    this.conflict.set(null);
    if (other.id === this.id()) {
      this.base = { version: other.version };
      this.discardDraft();
    } else {
      // A new recipe that did reach food-api and was edited there: it has its own page.
      this.drafts.clear(this.draftKey());
      this.leaving = true;
      void this.router.navigate(['/my-recipes', other.id], {
        replaceUrl: true,
      });
    }
  }

  protected discardDraft(): void {
    this.drafts.clear(this.draftKey());
    this.fill(JSON.parse(this.baseline()) as RecipeInput);
    this.draftRestored.set(false);
    this.submitted.set(false);
    this.refusals.set([]);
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
  protected save(): void {
    if (this.saving()) {
      return;
    }
    if (this.conflict()) {
      this.focus('recipe-conflict');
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
    const sent: Sent = {
      recipe: value,
      ingredients: this.ingredients().filter((row) => row.name.trim()),
      steps: this.steps().filter((row) => row.text.trim()),
    };
    const id = this.id();
    const creating = this.creating();
    this.saving.set(true);
    this.refusals.set([]);
    this.loginNeeded.set(false);
    const base: SaveBase = {
      ...this.base,
      sent: remember(value, this.base.sent),
    };
    if (creating) {
      base.createKey ??= crypto.randomUUID();
    }
    this.base = base;
    if (creating || this.dirty()) {
      // Stored before sending, so closing the page mid-save keeps what was sent.
      this.drafts.save(this.draftKey(), value, base);
    }
    const request =
      creating || !id
        ? this.api.create(value, base.createKey, base.version)
        : this.api.update(id, value, base.version ?? UNKNOWN_VERSION);
    request.subscribe({
      next: (saved) => {
        this.drafts.clear(this.draftKey());
        this.baseline.set(JSON.stringify(value));
        this.leaving = true;
        this.toasts.success(this.i18n.t('recipeForm.saved'));
        void this.router.navigate(['/my-recipes', saved.id], {
          replaceUrl: creating,
        });
      },
      error: (error: unknown) => {
        this.saving.set(false);
        const stored = editedElsewhere(error);
        if (stored && wasSent(stored, this.base.sent)) {
          // An earlier save did arrive, and the text has changed since: go on from it.
          this.base = { ...this.base, version: stored.version, sent: [] };
          this.save();
        } else if (stored) {
          this.baseline.set(shape(fromRecipe(stored)));
          this.draftRestored.set(false);
          this.conflict.set(stored);
          this.focus('recipe-conflict');
        } else if (sessionEnded(error)) {
          this.loginNeeded.set(true);
        } else if (!creating && recipeNotFound(error)) {
          this.base = NEW;
          this.baseline.set(JSON.stringify(EMPTY));
          this.draftRestored.set(false);
          this.gone.set(true);
          this.focus('recipe-gone');
        } else {
          this.showRefusal(error, sent);
        }
      },
    });
  }

  /** Points at the fields to correct. Without any, says whether a repeat can help. */
  private showRefusal(error: unknown, sent: Sent): void {
    this.refusals.set(
      violations(error)
        .map((violation) => this.locate(violation, sent))
        .filter((refusal) => refusal !== null),
    );
    if (this.standing().length) {
      this.focusFirstInvalid();
      return;
    }
    const invalid = error instanceof HttpErrorResponse && error.status === 400;
    this.toasts.error(
      this.i18n.t(invalid ? 'recipeForm.saveRefused' : 'recipeForm.saveFailed'),
    );
  }

  /** The control that a refused field came from; null for a field this form doesn't know. */
  private locate(violation: Violation, sent: Sent): Refusal | null {
    const { field, code, max } = violation;
    const [, name, index, part] = FIELD_PATTERN.exec(field) ?? [];
    const message: TranslationKey =
      code === 'size' && max
        ? 'recipeForm.tooLong'
        : code === 'pattern' && name === 'imageAddress'
          ? 'recipeForm.photoError'
          : 'recipeForm.refused';
    switch (name) {
      case 'title':
      case 'category':
      case 'imageAddress':
        return {
          control: name === 'imageAddress' ? 'recipe-photo' : `recipe-${name}`,
          message,
          max,
          holds: () => this.value()[name] === sent.recipe[name],
        };
      case 'ingredients':
      case 'steps': {
        const rows: readonly (IngredientRow | StepRow)[] = sent[name];
        // A list that is too long goes wrong at the first row over the limit.
        const row = rows[Number(index ?? max ?? 0)];
        if (!row) {
          return null;
        }
        const control =
          name === 'steps'
            ? 'step'
            : part === 'measure'
              ? 'ing-measure'
              : 'ing-name';
        const common = { control: `${control}-${row.key}`, list: name, max };
        return index === undefined
          ? {
              ...common,
              message:
                message === 'recipeForm.tooLong'
                  ? 'recipeForm.tooMany'
                  : message,
              holds: () => this.value()[name].length > (max ?? 0),
            }
          : {
              ...common,
              message,
              // An edit replaces the row, moving it doesn't.
              holds: () => (this[name]() as readonly unknown[]).includes(row),
            };
      }
      default:
        return null;
    }
  }

  /** Why food-api refused what this control still holds, for the user. */
  protected refused(control: string): string | null {
    return this.explain(this.standing().find((r) => r.control === control));
  }

  private refusedIn(list: Refusal['list']): string | null {
    return this.explain(this.standing().find((r) => r.list === list));
  }

  private explain(refusal: Refusal | undefined): string | null {
    return refusal
      ? this.i18n.t(refusal.message, { max: refusal.max ?? '' })
      : null;
  }

  /** The draft brings the form back after the login. */
  protected logIn(): void {
    if (this.dirty()) {
      this.drafts.save(this.draftKey(), this.value(), this.base);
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
    if (
      removed &&
      this.creating() &&
      removed.createKey === this.base.createKey
    ) {
      this.base = NEW;
    }
  }

  private focus(id: string): void {
    this.focusOn(() => document.getElementById(id));
  }

  private focusFirstInvalid(): void {
    this.focusOn(() =>
      this.host.nativeElement.querySelector<HTMLElement>('form [aria-invalid]'),
    );
  }

  private focusOn(find: () => HTMLElement | null): void {
    afterNextRender(
      () => {
        const el = find();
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

/** The recipe in the shape the form produces, for comparing. */
function shape(recipe: RecipeInput): string {
  return JSON.stringify(
    toRecipeInput({
      title: recipe.title,
      category: recipe.category ?? '',
      imageAddress: recipe.imageAddress ?? '',
      ingredients: recipe.ingredients.map((i) =>
        ingredientRow(i.name, i.measure ?? ''),
      ),
      steps: recipe.steps.map((s) => stepRow(s)),
    }),
  );
}

function remember(value: RecipeInput, sent: RecipeInput[] = []): RecipeInput[] {
  const json = JSON.stringify(value);
  const others = sent.filter((attempt) => JSON.stringify(attempt) !== json);
  return [...others, value].slice(-MAX_SENT);
}

/** Whether the stored recipe is what this form sent earlier. */
function wasSent(stored: MyRecipe, sent: RecipeInput[] = []): boolean {
  const recipe = shape(fromRecipe(stored));
  return sent.some((attempt) => JSON.stringify(attempt) === recipe);
}
