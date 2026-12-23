/**
 * English is the source dictionary. Romanian and Russian are typed against it,
 * so a missing or extra key fails the build.
 *
 * A plural entry is an object keyed by Intl.PluralRules categories
 * (one, few, many, other). `{count}` and other `{name}` placeholders are filled in.
 */
export const en = {
  app: {
    name: 'Zest Kitchen',
    skipToContent: 'Skip to content',
  },
  nav: {
    main: 'Main',
    discover: 'Discover',
    search: 'Search',
    add: 'Add',
    addRecipe: 'Add recipe',
    myRecipes: 'My recipes',
  },
  auth: {
    login: 'Log in',
    logout: 'Log out',
    profile: 'Profile',
    signedInAs: 'Signed in as {name}',
  },
  language: {
    label: 'Language',
    en: 'English',
    ro: 'Română',
    ru: 'Русский',
  },
  footer: {
    about:
      'Zest Kitchen helps you find a recipe for tonight and keep your own. Recipes from TheMealDB are shown in English.',
    mealDb: 'Recipes from TheMealDB',
    sourceCode: 'Source code',
  },
  discover: {
    title: 'What are you cooking tonight?',
    searchLabel: 'Search recipes',
    searchPlaceholder: 'Try salmon or Italian',
    ideaLabel: 'Idea for today',
    anotherIdea: 'Another',
    anotherIdeaLabel: 'Show another idea',
    viewRecipe: 'View recipe',
    categoriesLabel: 'Categories',
    popular: 'Popular recipes',
    seeAll: 'See all recipes',
  },
  search: {
    title: 'Search recipes',
    label: 'Search recipes',
    placeholder: 'Recipe name, category or cuisine',
    hint: 'Recipe names are searched in English. Categories and cuisines work in any language.',
    allCategories: 'All',
    categoryLabel: 'Category',
    areaLabel: 'Cuisine',
    allAreas: 'All cuisines',
    results: 'Search results',
    showMore: 'Show more',
    emptyTitle: 'No recipes match that search',
    emptyText: 'Check the spelling, or clear the filters and pick a category.',
    clearFilters: 'Clear filters',
    tryCategory: 'Popular categories',
  },
  recipe: {
    title: 'Recipe',
    back: 'Back to recipes',
    ingredients: 'Ingredients',
    method: 'Method',
    youtube: 'Watch on YouTube',
    source: 'Original recipe',
    notFoundTitle: 'Recipe not found',
    notFoundText: 'It may have been removed from TheMealDB.',
    metaSeparator: ', ',
  },
  myRecipes: {
    title: 'My recipes',
  },
  newRecipe: {
    title: 'New recipe',
  },
  placeholder: {
    title: 'This screen is being built',
    text: 'It arrives in one of the next updates.',
    back: 'Back to Discover',
  },
  notFound: {
    title: 'Page not found',
    text: 'The link may be old, or the page has moved.',
    action: 'Go to Discover',
  },
  states: {
    loading: 'Loading',
    errorTitle: 'Something went wrong',
    errorText: 'Check your connection and try again.',
    retry: 'Try again',
  },
  dialog: {
    cancel: 'Cancel',
    close: 'Close',
  },
  toast: {
    dismiss: 'Dismiss',
  },
  count: {
    ingredients: { one: '{count} item', other: '{count} items' },
    ready: { one: '{done} of {count} ready', other: '{done} of {count} ready' },
    recipes: { one: '{count} recipe', other: '{count} recipes' },
  },
  categories: {
    Beef: 'Beef',
    Breakfast: 'Breakfast',
    Chicken: 'Chicken',
    Dessert: 'Dessert',
    Goat: 'Goat',
    Lamb: 'Lamb',
    Miscellaneous: 'Miscellaneous',
    Pasta: 'Pasta',
    Pork: 'Pork',
    Seafood: 'Seafood',
    Side: 'Side',
    Starter: 'Starter',
    Vegan: 'Vegan',
    Vegetarian: 'Vegetarian',
  },
  areas: {
    Algerian: 'Algerian',
    American: 'American',
    Argentinian: 'Argentinian',
    Australian: 'Australian',
    British: 'British',
    Canadian: 'Canadian',
    Chinese: 'Chinese',
    Croatian: 'Croatian',
    Dutch: 'Dutch',
    Egyptian: 'Egyptian',
    Filipino: 'Filipino',
    French: 'French',
    Greek: 'Greek',
    Indian: 'Indian',
    Irish: 'Irish',
    Italian: 'Italian',
    Jamaican: 'Jamaican',
    Japanese: 'Japanese',
    Kenyan: 'Kenyan',
    Malaysian: 'Malaysian',
    Mexican: 'Mexican',
    Moroccan: 'Moroccan',
    Norwegian: 'Norwegian',
    Polish: 'Polish',
    Portuguese: 'Portuguese',
    Russian: 'Russian',
    'Saudi Arabian': 'Saudi Arabian',
    Slovakian: 'Slovakian',
    Spanish: 'Spanish',
    Syrian: 'Syrian',
    Thai: 'Thai',
    Tunisian: 'Tunisian',
    Turkish: 'Turkish',
    Ukrainian: 'Ukrainian',
    Uruguayan: 'Uruguayan',
    Venezulan: 'Venezulan',
    Vietnamese: 'Vietnamese',
    Unknown: 'Unknown',
  },
} as const;

type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };
type PluralShape = { readonly one: string; readonly other: string };
type Localize<T> = T extends PluralShape
  ? Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }
  : T extends string
    ? string
    : { [K in keyof T]: Localize<T[K]> };

export type Dictionary = Localize<Widen<typeof en>>;
