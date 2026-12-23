import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { meal, provideFakeMealDb, summary } from '../../../testing/meal-db';
import { I18nService } from '../i18n/i18n.service';
import { RecipeSearchService, intersectById } from './recipe-search';

describe('RecipeSearchService', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [
        provideFakeMealDb({
          search: {
            pie: [
              meal('1', 'Beef pie'),
              meal('2', 'Fish pie', { strCategory: 'Seafood' }),
            ],
            '': [meal('9', 'Popular one')],
          },
          byCategory: {
            Beef: [summary('1', 'Beef pie'), summary('3', 'Beef stew')],
          },
          byArea: {
            British: [summary('3', 'Beef stew'), summary('4', 'Scones')],
          },
        }),
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
    return TestBed.inject(RecipeSearchService);
  }

  it('turns a typed category or cuisine name in any language into a filter', () => {
    const search = setup();
    expect(
      search.normalize({ q: 'Говядина', category: null, area: null }),
    ).toEqual({
      q: '',
      category: 'Beef',
      area: null,
    });
    expect(
      search.normalize({ q: 'italiana', category: null, area: null }).area,
    ).toBe('Italian');
    expect(
      search.normalize({ q: 'Italiană', category: null, area: null }).area,
    ).toBe('Italian');
    expect(search.normalize({ q: 'pie', category: null, area: null }).q).toBe(
      'pie',
    );
  });

  it('filters name results by category', async () => {
    const search = setup();
    const result = await firstValueFrom(
      search.run({ q: 'pie', category: 'Beef', area: null }),
    );
    expect(result.hits.map((h) => h.name)).toEqual(['Beef pie']);
  });

  it('intersects category and cuisine by idMeal', async () => {
    const search = setup();
    const result = await firstValueFrom(
      search.run({ q: '', category: 'Beef', area: 'British' }),
    );
    expect(result.hits.map((h) => h.id)).toEqual(['3']);
    expect(result.hits[0]).toMatchObject({ category: 'Beef', area: 'British' });
  });

  it('shows a general selection when nothing is filtered', async () => {
    const search = setup();
    const result = await firstValueFrom(
      search.run({ q: '', category: null, area: null }),
    );
    expect(result.hits.map((h) => h.name)).toEqual(['Popular one']);
  });

  it('writes category and cuisine in the current language', () => {
    const search = setup();
    TestBed.inject(I18nService).setLanguage('ru');
    expect(search.meta({ category: 'Beef', area: 'British' })).toBe(
      'Говядина, Британская',
    );
    expect(search.meta({ category: 'Brand new', area: null })).toBe(
      'Brand new',
    );
  });
});

describe('intersectById', () => {
  it('keeps the order of the first list', () => {
    const a = [{ idMeal: '3' }, { idMeal: '1' }, { idMeal: '2' }];
    const b = [{ idMeal: '2' }, { idMeal: '3' }];
    expect(intersectById(a, b).map((m) => m.idMeal)).toEqual(['3', '2']);
  });
});
