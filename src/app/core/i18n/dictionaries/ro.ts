import type { Dictionary } from './en';

export const ro: Dictionary = {
  app: {
    name: 'Zest Kitchen',
    skipToContent: 'Salt la conținut',
  },
  nav: {
    main: 'Principal',
    discover: 'Descoperă',
    search: 'Caută',
    add: 'Adaugă',
    addRecipe: 'Adaugă rețetă',
    myRecipes: 'Rețetele mele',
  },
  auth: {
    login: 'Autentificare',
    logout: 'Deconectare',
    profile: 'Profil',
    signedInAs: 'Conectat ca {name}',
  },
  language: {
    label: 'Limba',
    en: 'English',
    ro: 'Română',
    ru: 'Русский',
  },
  footer: {
    about:
      'Zest Kitchen te ajută să găsești o rețetă pentru diseară și să le păstrezi pe ale tale. Rețetele din TheMealDB sunt afișate în engleză.',
    mealDb: 'Rețete din TheMealDB',
    sourceCode: 'Cod sursă',
  },
  discover: {
    title: 'Ce gătești diseară?',
    comingTitle: 'Rețetele sunt pe drum',
    comingText:
      'Căutarea, categoriile și ideea zilei vin în următoarea actualizare.',
  },
  search: {
    title: 'Caută rețete',
  },
  recipe: {
    title: 'Rețetă',
  },
  myRecipes: {
    title: 'Rețetele mele',
  },
  newRecipe: {
    title: 'Rețetă nouă',
  },
  placeholder: {
    title: 'Acest ecran este în lucru',
    text: 'Apare într-una dintre actualizările următoare.',
    back: 'Înapoi la Descoperă',
  },
  notFound: {
    title: 'Pagina nu a fost găsită',
    text: 'Linkul poate fi vechi sau pagina s-a mutat.',
    action: 'Mergi la Descoperă',
  },
  states: {
    loading: 'Se încarcă',
    errorTitle: 'Ceva n-a mers bine',
    errorText: 'Verifică conexiunea și încearcă din nou.',
    retry: 'Încearcă din nou',
  },
  dialog: {
    cancel: 'Anulează',
    close: 'Închide',
  },
  toast: {
    dismiss: 'Închide',
  },
  count: {
    recipes: {
      one: '{count} rețetă',
      few: '{count} rețete',
      other: '{count} de rețete',
    },
  },
};
