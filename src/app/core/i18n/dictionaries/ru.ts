import type { Dictionary } from './en';

export const ru: Dictionary = {
  app: {
    name: 'Zest Kitchen',
    skipToContent: 'Перейти к содержимому',
  },
  nav: {
    main: 'Основное',
    discover: 'Главная',
    search: 'Поиск',
    add: 'Добавить',
    addRecipe: 'Добавить рецепт',
    myRecipes: 'Мои рецепты',
  },
  auth: {
    login: 'Войти',
    logout: 'Выйти',
    profile: 'Профиль',
    signedInAs: 'Вы вошли как {name}',
  },
  language: {
    label: 'Язык',
    en: 'English',
    ro: 'Română',
    ru: 'Русский',
  },
  footer: {
    about:
      'Zest Kitchen помогает найти рецепт на сегодня и хранить свои. Рецепты из TheMealDB показаны на английском.',
    mealDb: 'Рецепты из TheMealDB',
    sourceCode: 'Исходный код',
  },
  discover: {
    title: 'Что приготовим сегодня?',
    comingTitle: 'Рецепты уже в пути',
    comingText:
      'Поиск, категории и идея на сегодня появятся в следующем обновлении.',
  },
  search: {
    title: 'Поиск рецептов',
  },
  recipe: {
    title: 'Рецепт',
  },
  myRecipes: {
    title: 'Мои рецепты',
  },
  newRecipe: {
    title: 'Новый рецепт',
  },
  placeholder: {
    title: 'Этот экран ещё в работе',
    text: 'Он появится в одном из следующих обновлений.',
    back: 'На главную',
  },
  notFound: {
    title: 'Страница не найдена',
    text: 'Возможно, ссылка устарела или страница переехала.',
    action: 'На главную',
  },
  states: {
    loading: 'Загрузка',
    errorTitle: 'Что-то пошло не так',
    errorText: 'Проверьте подключение и попробуйте ещё раз.',
    retry: 'Повторить',
  },
  dialog: {
    cancel: 'Отмена',
    close: 'Закрыть',
  },
  toast: {
    dismiss: 'Закрыть',
  },
  count: {
    recipes: {
      one: '{count} рецепт',
      few: '{count} рецепта',
      many: '{count} рецептов',
      other: '{count} рецепта',
    },
  },
};
