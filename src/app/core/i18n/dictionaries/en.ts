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
    comingTitle: 'Recipes are on their way',
    comingText:
      'Search, categories and the idea for today arrive in the next update.',
  },
  search: {
    title: 'Search recipes',
  },
  recipe: {
    title: 'Recipe',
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
    recipes: { one: '{count} recipe', other: '{count} recipes' },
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
