import type { MealDetails } from '../models/meal-db';
import { extractIngredients } from './ingredients';

describe('extractIngredients', () => {
  it('pairs names with measures and drops empty slots', () => {
    const meal = {
      strIngredient1: 'Beef',
      strMeasure1: '500g',
      strIngredient2: '  Mustard ',
      strMeasure2: '2 tbsp',
      strIngredient3: '',
      strMeasure3: ' ',
      strIngredient4: null,
      strMeasure4: null,
      strIngredient5: 'Salt',
      strMeasure5: null,
    } as unknown as MealDetails;

    expect(extractIngredients(meal)).toEqual([
      { name: 'Beef', measure: '500g' },
      { name: 'Mustard', measure: '2 tbsp' },
      { name: 'Salt', measure: '' },
    ]);
  });

  it('reads all twenty slots', () => {
    const meal = {
      strIngredient20: 'Parsley',
      strMeasure20: 'to serve',
    } as unknown as MealDetails;
    expect(extractIngredients(meal)).toEqual([
      { name: 'Parsley', measure: 'to serve' },
    ]);
  });
});
