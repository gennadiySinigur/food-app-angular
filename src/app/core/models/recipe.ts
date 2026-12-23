export interface Ingredient {
  name: string;
  measure: string;
}

/** A recipe the user keeps in food-api. */
export interface MyRecipe {
  title: string;
  category: string;
  imageAddress: string;
  instruction: string;
  ingredients: Ingredient[];
}

export interface MyRecipeWithId extends MyRecipe {
  id: string;
}
