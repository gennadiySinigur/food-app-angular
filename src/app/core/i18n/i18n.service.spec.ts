import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { en } from './dictionaries/en';
import { ro } from './dictionaries/ro';
import { ru } from './dictionaries/ru';
import {
  I18nService,
  LANGUAGE_STORAGE_KEY,
  detectLanguage,
} from './i18n.service';

function keyPaths(node: unknown, prefix = ''): string[] {
  if (typeof node !== 'object' || node === null) {
    return [prefix];
  }
  const entries = Object.entries(node);
  // Plural entries may have different categories per language; compare the key itself.
  if (
    entries.every(([, value]) => typeof value === 'string') &&
    'other' in node
  ) {
    return [prefix];
  }
  return entries.flatMap(([key, value]) =>
    keyPaths(value, prefix ? `${prefix}.${key}` : key),
  );
}

describe('detectLanguage', () => {
  it('picks the first supported browser language', () => {
    expect(detectLanguage(['de-DE', 'ru-RU', 'en'])).toBe('ru');
    expect(detectLanguage(['ro-MD'])).toBe('ro');
    expect(detectLanguage(['mo'])).toBe('ro');
  });

  it('falls back to English', () => {
    expect(detectLanguage(['fr-FR', 'de'])).toBe('en');
    expect(detectLanguage([])).toBe('en');
  });
});

describe('dictionaries', () => {
  it('have the same keys in all three languages', () => {
    const english = keyPaths(en).sort();
    expect(keyPaths(ro).sort()).toEqual(english);
    expect(keyPaths(ru).sort()).toEqual(english);
  });

  it('keep Romanian diacritics', () => {
    expect(ro.nav.discover).toBe('Descoperă');
    expect(ro.app.skipToContent).toContain('ț');
  });
});

describe('I18nService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  function create(): I18nService {
    return TestBed.inject(I18nService);
  }

  it('uses a stored language first', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ro');
    expect(create().language()).toBe('ro');
  });

  it('ignores a stored value that is not a supported language', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'xx');
    expect(['en', 'ro', 'ru']).toContain(create().language());
  });

  it('translates and fills placeholders', () => {
    const i18n = create();
    i18n.setLanguage('en');
    expect(i18n.t('nav.myRecipes')).toBe('My recipes');
    expect(i18n.t('auth.signedInAs', { name: 'Ana' })).toBe('Signed in as Ana');
    i18n.setLanguage('ru');
    expect(i18n.t('nav.myRecipes')).toBe('Мои рецепты');
  });

  it('remembers the choice and sets the document language', () => {
    const i18n = create();
    i18n.setLanguage('ru');
    TestBed.tick();
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ru');
    expect(TestBed.inject(DOCUMENT).documentElement.lang).toBe('ru');
  });

  it('uses the right plural form in each language', () => {
    const i18n = create();
    i18n.setLanguage('ru');
    expect(i18n.plural('count.recipes', 1)).toBe('1 рецепт');
    expect(i18n.plural('count.recipes', 3)).toBe('3 рецепта');
    expect(i18n.plural('count.recipes', 5)).toBe('5 рецептов');
    expect(i18n.plural('count.recipes', 21)).toBe('21 рецепт');

    i18n.setLanguage('ro');
    expect(i18n.plural('count.recipes', 1)).toBe('1 rețetă');
    expect(i18n.plural('count.recipes', 2)).toBe('2 rețete');
    expect(i18n.plural('count.recipes', 20)).toBe('20 de rețete');

    i18n.setLanguage('en');
    expect(i18n.plural('count.recipes', 1)).toBe('1 recipe');
    expect(i18n.plural('count.recipes', 95)).toBe('95 recipes');
  });
});
