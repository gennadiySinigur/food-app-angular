# Food App

[![CI](https://github.com/gennadiySinigur/food-app-angular/actions/workflows/ci.yml/badge.svg)](https://github.com/gennadiySinigur/food-app-angular/actions/workflows/ci.yml)

A recipe app built with Angular. Browse meals from [TheMealDB](https://www.themealdb.com), and keep your own recipes in a separate Spring Boot backend, [food-api](https://github.com/gennadiySinigur/food-api).

## Features

- Browse meal categories, the meals in each one, and full recipe details
- Add, edit and delete your own recipes, with any number of ingredients
- Log in with Auth0; the My Recipes page requires it
- Confirm before deleting: the page is blocked until you answer

## Stack

Angular 14, TypeScript 4.7, RxJS 7, Reactive Forms, Auth0 Angular SDK, SCSS

## How it fits together

```mermaid
flowchart LR
  App[food-app-angular<br/>localhost:4200] -->|categories, meals| MealDB[TheMealDB API]
  App -->|my recipes| API[food-api<br/>localhost:8080]
  App -->|login| Auth0
  API --> DB[(PostgreSQL)]
```

## Getting started

You need Node.js and npm. The dev build has been checked on Node.js 22.

```bash
git clone https://github.com/gennadiySinigur/food-app-angular.git
cd food-app-angular
npm ci
npm start
```

Open http://localhost:4200. Categories and meals work right away.

For My Recipes, also start [food-api](https://github.com/gennadiySinigur/food-api#getting-started) on port 8080.

### Tests and build

```bash
npm test -- --watch=false --browsers=ChromeHeadless
npm run build
```

### Configuration

| Setting | Where |
| --- | --- |
| TheMealDB and food-api addresses | `src/environments/environment.ts` |
| Auth0 domain and client ID | `AuthModule.forRoot` in `src/app/app.module.ts` |

To use your own Auth0 tenant, create a Single Page Application there and add `http://localhost:4200` to its allowed callback URLs, logout URLs and web origins.

## Deploy to Vercel

`vercel.json` holds the settings, so importing the repository into [Vercel](https://vercel.com) needs no extra setup.

1. Deploy [food-api](https://github.com/gennadiySinigur/food-api#deploy-for-free) first and copy its Render URL.
2. In `vercel.json`, replace `REPLACE-WITH-RENDER-SERVICE.onrender.com` with that URL. Vercel forwards `/api/*` to it, and the production build already calls `/api`, so the browser never leaves the app's domain and CORS does not come into play.
3. Import the repository into Vercel. It builds with `npm run build` on Node.js 22 (set in `engines`) and serves `dist/food-app`. Other paths fall back to `index.html`, so links like `/my-recipes` open directly.
4. In Auth0, add the Vercel address (for example `https://<project>.vercel.app`) to the allowed callback URLs, logout URLs and web origins.

The free Render service stops after 15 minutes without requests, so the first My Recipes request after a pause can take about a minute.

## Routes

| Path | Page |
| --- | --- |
| `/categories` | Meal categories |
| `/categories/:id` | Meals in a category |
| `/categories/recipes/:id` | Meal details |
| `/my-recipes` | Your recipes and the add form (login required) |
| `/my-recipes/:id` | Your recipe, with edit and delete |
| `/my-recipes/:id/update` | Edit form |

## Project structure

```
src/app/
  core/      home, about and auth pages, AuthGuard
  recipes/   recipe pages, forms, models and API services
  shared/    header, footer, toast, confirmation and UI blocking
```

## Implementation notes

- `RecipesService` caches category and meal requests with `shareReplay`, so going back to a page does not have to repeat the request.
- TheMealDB returns ingredients as numbered fields (`strIngredient1`, `strMeasure1` and so on). `TransformResponseDataService` turns them into a single list.
- `ToastService`, `ConfirmationService` and `BlockUIService` work together to handle the delete confirmation.

## Current limitations

- Login protects only the `/my-recipes` page in the browser. The API does not check tokens, and recipes are not tied to a user.
- The Home, About, Login and Registration pages are placeholders.
