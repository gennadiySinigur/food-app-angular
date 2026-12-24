import { Routes } from '@angular/router';

import { requireLogin } from './core/auth/auth.guard';
import { confirmLeave } from './pages/my-recipes/confirm-leave';

const recipeForm = () => import('./pages/my-recipes/recipe-form');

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
  {
    path: 'recipes/:id/cook',
    title: 'cook.title',
    data: { bare: true },
    loadComponent: () => import('./pages/cook/meal-cook'),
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
        loadComponent: () => import('./pages/my-recipes/my-recipes'),
      },
      {
        path: 'new',
        title: 'recipeForm.newTitle',
        loadComponent: recipeForm,
        canDeactivate: [confirmLeave],
      },
      {
        path: ':id',
        title: 'recipe.title',
        loadComponent: () => import('./pages/my-recipes/my-recipe'),
      },
      {
        path: ':id/cook',
        title: 'cook.title',
        data: { bare: true },
        loadComponent: () => import('./pages/cook/my-cook'),
      },
      {
        path: ':id/edit',
        title: 'recipeForm.editTitle',
        loadComponent: recipeForm,
        canDeactivate: [confirmLeave],
      },
    ],
  },
  {
    path: '**',
    title: 'notFound.title',
    loadComponent: () => import('./pages/not-found'),
  },
];
