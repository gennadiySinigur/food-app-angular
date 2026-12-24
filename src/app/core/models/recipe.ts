export interface IngredientLine {
  name: string;
  measure: string | null;
}

/** A recipe the signed-in user keeps in food-api. */
export interface MyRecipe {
  id: string;
  title: string;
  category: string | null;
  imageAddress: string | null;
  ingredients: IngredientLine[];
  steps: string[];
  createdDate?: string | null;
  lastUpdatedDate?: string | null;
  /** Raised by food-api with every change. Sent back with an edit, see MyRecipesService. */
  version?: number;
}

/**
 * A recipe in the list: food-api sends only what the list shows. The whole
 * recipe comes from `MyRecipesService.get`.
 */
export type RecipeSummary = Pick<
  MyRecipe,
  'id' | 'title' | 'category' | 'imageAddress'
>;

/** What the form sends to food-api for a new or changed recipe. */
export type RecipeInput = Omit<
  MyRecipe,
  'id' | 'createdDate' | 'lastUpdatedDate' | 'version'
>;

/** An ingredient read from TheMealDB, where the measure is always text. */
export interface Ingredient {
  name: string;
  measure: string;
}
