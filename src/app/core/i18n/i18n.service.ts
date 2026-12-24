import {
  DOCUMENT,
  Injectable,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';

import { en, type Dictionary } from './dictionaries/en';
import { ro } from './dictionaries/ro';
import { ru } from './dictionaries/ru';

export const LANGUAGES = ['en', 'ro', 'ru'] as const;
export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_STORAGE_KEY = 'zk.lang';

const DICTIONARIES: Record<Language, Dictionary> = { en, ro, ru };

type PluralEntry = Partial<Record<Intl.LDMLPluralRule, string>> & {
  other: string;
};

/** Dot paths to plain strings, e.g. 'nav.discover'. */
type StringPaths<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends PluralEntry
      ? never
      : StringPaths<T[K], `${P}${K}.`>;
}[keyof T & string];

/** Dot paths to plural entries, e.g. 'count.recipes'. */
type PluralPaths<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? never
    : T[K] extends PluralEntry
      ? `${P}${K}`
      : PluralPaths<T[K], `${P}${K}.`>;
}[keyof T & string];

export type TranslationKey = StringPaths<Dictionary>;
export type PluralKey = PluralPaths<Dictionary>;
export type Params = Record<string, string | number>;
export type TermGroup = 'categories' | 'areas';

export function isLanguage(value: unknown): value is Language {
  return (
    typeof value === 'string' &&
    (LANGUAGES as readonly string[]).includes(value)
  );
}

/** First of the browser's languages that we support, otherwise English. */
export function detectLanguage(browserLanguages: readonly string[]): Language {
  for (const tag of browserLanguages) {
    const base = tag.toLowerCase().split('-')[0];
    // Moldovan locale tags (mo, ro-MD) map to Romanian.
    const normalized = base === 'mo' ? 'ro' : base;
    if (isLanguage(normalized)) {
      return normalized;
    }
  }
  return 'en';
}

function lookup(dictionary: Dictionary, key: string): unknown {
  return key
    .split('.')
    .reduce<unknown>(
      (node, part) =>
        node && typeof node === 'object'
          ? (node as Record<string, unknown>)[part]
          : undefined,
      dictionary,
    );
}

function interpolate(template: string, params?: Params): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/**
 * Signal-based translations. The language switches without a reload:
 * templates that call `t()` re-render when `language` changes.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly document = inject(DOCUMENT);
  private readonly storage = safeStorage(this.document.defaultView);

  readonly languages = LANGUAGES;
  readonly language = signal<Language>(this.initialLanguage());
  private readonly dictionary = computed(() => DICTIONARIES[this.language()]);
  private readonly pluralRules = computed(
    () => new Intl.PluralRules(this.language()),
  );

  constructor() {
    effect(() => {
      const language = this.language();
      this.document.documentElement.lang = language;
      this.storage?.setItem(LANGUAGE_STORAGE_KEY, language);
    });
  }

  setLanguage(language: Language): void {
    this.language.set(language);
  }

  t(key: TranslationKey, params?: Params): string {
    const value = lookup(this.dictionary(), key) ?? lookup(en, key);
    return typeof value === 'string' ? interpolate(value, params) : key;
  }

  plural(key: PluralKey, count: number, params?: Params): string {
    const entry = (lookup(this.dictionary(), key) ?? lookup(en, key)) as
      PluralEntry | undefined;
    if (!entry) {
      return key;
    }
    const category = this.pluralRules().select(count);
    const template = entry[category] ?? entry.other;
    const formatted = new Intl.NumberFormat(this.language()).format(count);
    return interpolate(template, { ...params, count: formatted });
  }

  /** A TheMealDB category or cuisine in the current language; unknown names stay as they are. */
  term(group: TermGroup, name: string): string {
    const terms = this.dictionary()[group] as Record<string, string>;
    return terms[name] ?? name;
  }

  /**
   * Finds the TheMealDB category or cuisine whose name, in any of the three
   * languages, equals the text. Case and diacritics are ignored.
   */
  findTerm(group: TermGroup, text: string): string | null {
    const wanted = fold(text);
    if (!wanted) {
      return null;
    }
    for (const dictionary of Object.values(DICTIONARIES)) {
      const terms = dictionary[group] as Record<string, string>;
      for (const [name, label] of Object.entries(terms)) {
        if (fold(name) === wanted || fold(label) === wanted) {
          return name;
        }
      }
    }
    return null;
  }

  private initialLanguage(): Language {
    const stored = this.storage?.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguage(stored)) {
      return stored;
    }
    const nav = this.document.defaultView?.navigator;
    return detectLanguage(
      nav?.languages?.length ? nav.languages : [nav?.language ?? 'en'],
    );
  }
}

/** Lower case, no diacritics, single spaces. */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function safeStorage(view: Window | null): Storage | null {
  try {
    return view?.localStorage ?? null;
  } catch {
    return null;
  }
}
