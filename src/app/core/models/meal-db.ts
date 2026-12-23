// Shapes returned by TheMealDB (https://www.themealdb.com/api.php).

export interface MealSummary {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
}

export interface MealList {
  meals: MealSummary[] | null;
}

type Numbered<Prefix extends string> = {
  [
    N in
      | 1
      | 2
      | 3
      | 4
      | 5
      | 6
      | 7
      | 8
      | 9
      | 10
      | 11
      | 12
      | 13
      | 14
      | 15
      | 16
      | 17
      | 18
      | 19
      | 20 as `${Prefix}${N}`
  ]?: string | null;
};

export type MealDetails = MealSummary &
  Numbered<'strIngredient'> &
  Numbered<'strMeasure'> & {
    strDrinkAlternate: string | null;
    strCategory: string;
    strArea: string;
    strInstructions: string;
    strTags: string | null;
    strYoutube: string | null;
    strSource: string | null;
    strImageSource: string | null;
    strCreativeCommonsConfirmed: string | null;
    dateModified: string | null;
  };

export interface MealDetailsResponse {
  meals: MealDetails[] | null;
}

export interface MealCategory {
  idCategory: string;
  strCategory: string;
  strCategoryThumb: string;
  strCategoryDescription: string;
}

export interface MealCategoriesResponse {
  categories: MealCategory[];
}

export interface MealAreasResponse {
  meals: { strArea: string }[];
}
