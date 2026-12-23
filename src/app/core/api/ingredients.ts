import type { Ingredient } from '../models/recipe';
import type { MealDetails } from '../models/meal-db';

const MAX_INGREDIENTS = 20;

/**
 * TheMealDB returns ingredients as numbered fields (strIngredient1..20,
 * strMeasure1..20). This turns them into one list and drops the empty slots.
 */
export function extractIngredients(meal: MealDetails): Ingredient[] {
  const ingredients: Ingredient[] = [];
  for (let i = 1; i <= MAX_INGREDIENTS; i++) {
    const name =
      meal[`strIngredient${i}` as keyof MealDetails]?.toString().trim() ?? '';
    const measure =
      meal[`strMeasure${i}` as keyof MealDetails]?.toString().trim() ?? '';
    if (name) {
      ingredients.push({ name, measure });
    }
  }
  return ingredients;
}
