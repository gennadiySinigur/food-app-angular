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
