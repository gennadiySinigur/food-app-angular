import { Routes } from '@angular/router';

import { requireLogin } from './core/auth/auth.guard';

const placeholder = () => import('./pages/placeholder');

export const routes: Routes = [
  {
    path: '',
    title: 'nav.discover',
    loadComponent: () => import('./pages/discover'),
  },
  {
    path: 'search',
    title: 'search.title',
    loadComponent: () => import('./pages/search'),
  },
  {
    path: 'recipes/:id',
    title: 'recipe.title',
    loadComponent: () => import('./pages/recipe'),
  },

  // Addresses from the old app.
  { path: 'categories', pathMatch: 'full', redirectTo: '/search' },
  { path: 'categories/recipes/:id', redirectTo: '/recipes/:id' },
  {
    path: 'categories/:category',
    redirectTo: ({ params }) =>
      `/search?category=${encodeURIComponent(params['category'])}`,
  },
  { path: 'my-recipes/:id/update', redirectTo: '/my-recipes/:id/edit' },
  { path: 'about', redirectTo: '/' },
  { path: 'login', redirectTo: '/my-recipes' },
  { path: 'registration', redirectTo: '/my-recipes' },

  {
    path: 'my-recipes',
    canActivate: [requireLogin],
    children: [
      {
        path: '',
        title: 'myRecipes.title',
        loadComponent: placeholder,
        data: { titleKey: 'myRecipes.title' },
      },
      {
        path: 'new',
        title: 'newRecipe.title',
        loadComponent: placeholder,
        data: { titleKey: 'newRecipe.title' },
      },
      {
        path: ':id',
        title: 'recipe.title',
        loadComponent: placeholder,
        data: { titleKey: 'recipe.title' },
      },
      {
        path: ':id/edit',
        title: 'recipe.title',
        loadComponent: placeholder,
        data: { titleKey: 'recipe.title' },
      },
    ],
  },
  {
    path: '**',
    title: 'notFound.title',
    loadComponent: () => import('./pages/not-found'),
  },
];
