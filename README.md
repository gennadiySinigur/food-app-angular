# Zest Kitchen

[![CI](https://github.com/gennadiySinigur/food-app-angular/actions/workflows/ci.yml/badge.svg)](https://github.com/gennadiySinigur/food-app-angular/actions/workflows/ci.yml)

Find a recipe for tonight and keep your own. Recipes come from [TheMealDB](https://www.themealdb.com); your own recipes are stored by a Spring Boot backend, [food-api](https://github.com/gennadiySinigur/food-api).

## Features

- **Discover:** an idea for today, categories and popular recipes.
- **Search:** results as you type, category and cuisine filters kept in the address, 24 at a time.
- **Recipe:** ingredients you can tick off, numbered steps, YouTube and source links when the recipe has them.
- **Cooking mode:** one step per screen in large text, swipe or arrow keys to move, and the screen stays on where the browser allows it.
- **My recipes:** personal to each account (Auth0). Create, edit and delete, with a draft kept in the browser for each account, a warning before leaving unsaved changes, and a photo by link.
- **Three languages:** English, Romanian and Russian, switched without a reload. The first visit uses the browser's language.
- **Light and dark:** follows the device, or pick Light or Dark.
- **Ended session:** the page asks to log in again and brings you back to it, with an unsaved recipe still in the form.
- **Edited in two places:** if a recipe was changed on another device in the meantime, the form keeps your text and asks which version to keep. If it was deleted there, you can save your text as a new recipe.
- **Refused recipe:** when food-api refuses a field, the form marks that field and says what to correct, in the user's language. It suggests trying again only when that can help.
- **Slow server:** the site starts the sleeping free backend as soon as it opens, says so when a request takes over 5 seconds, repeats a request that was cut off meanwhile, and a repeated save never creates a second copy.

## Stack

Angular 22 (standalone components, signals, zoneless, lazy routes), TypeScript, Angular CDK (dialog, menu, focus), Auth0 Angular SDK, SCSS on CSS variables, Vitest. The font is Plus Jakarta Sans, served with the app.

## How it fits together

```mermaid
flowchart LR
  App[Zest Kitchen<br/>Vercel] -->|recipes, search| MealDB[TheMealDB API]
  App -->|/api/v1/my-recipes| API[food-api<br/>Render]
  App -->|sign in| Auth0
  API -->|checks tokens| Auth0
  API --> DB[(PostgreSQL)]
```

In production the app calls `/api/...` on its own domain and Vercel forwards it to food-api (see `vercel.ts`), so the browser never makes a cross-origin call.

## Getting started

You need Node.js 24 (or 22.22+).

```bash
git clone https://github.com/gennadiySinigur/food-app-angular.git
cd food-app-angular
npm ci
npm start
```

Open http://localhost:4200. Discover, search and recipes work right away. For My recipes, also run [food-api](https://github.com/gennadiySinigur/food-api#getting-started) on port 8080.

### Tests and build

```bash
npm test                # unit tests, once
npm run test:watch
npm run build           # production build in dist/zest-kitchen/browser
npm run build:preview   # the same with the audience of the staging food-api
```

CI runs the tests and both builds on every push to `main` and `redesign` and on pull requests.

### Configuration

| Setting | Where |
| --- | --- |
| TheMealDB and food-api addresses | `src/environments/environment*.ts` |
| Auth0 domain and client ID | `src/environments/environment*.ts` |
| Auth0 API audience: live and local | `src/environments/audience.ts` |
| Auth0 API audience: previews | `src/environments/audience.staging.ts` |
| Which food-api and which build production and previews use | `vercel.ts` |

To use your own Auth0 tenant:

1. Create a Single Page Application and add `http://localhost:4200` (and your deployed address) to its allowed callback URLs, logout URLs and web origins.
2. Create an API whose identifier matches the audience in `audience.ts`, and turn on **Allow Offline Access** so sessions renew with refresh tokens. For previews, create a second one that matches `audience.staging.ts`.
3. In the application's settings, turn on **Refresh Token Rotation**.

## Deploy

**Vercel** builds the app from this repository with the settings in `vercel.ts`. Production (`main`) talks to the live food-api; preview deployments (pull requests and the `redesign` branch) talk to a staging food-api with its own database, so testing never touches live data. Each food-api has its own Auth0 audience and refuses tokens issued for the other: previews are built with `npm run build:preview`, and every deployment stops if its audience and its food-api don't belong together (`scripts/check-audience.mjs`). Add each address you sign in from to the Auth0 application.

**food-api** runs on Render's free plan, which sleeps after 15 minutes without requests. The first request after a pause can take a minute or two; the app says so while it waits.

To shorten that wait, the app calls `/api/health` once per page load, after the page has loaded and with no token (`src/app/core/api/wake-api.ts`). Known crawlers and test tools are left out. Each wake-up keeps the instance running for about 16 minutes, and Render's 750 free hours a month are shared by all free services of the workspace, so nothing pings it on a schedule. A request that is still cut off while the server starts is repeated for up to 90 seconds if that is safe (`waking-retry.ts`).

**Errors.** Every error of food-api carries a `code` ([the list](https://github.com/gennadiySinigur/food-api#errors)). `src/app/core/api/api-error.ts` reads it, and the pages decide by it: `recipe_invalid` names the fields to correct, `recipe_changed` opens the choice of versions, `recipe_not_found` means that the recipe was deleted. The texts come from the app's dictionaries. Errors without a code, such as those of a proxy, are read by their status.

**Versions.** The app calls food-api at `/api/v1` (only the wake-up call has no version), so release a food-api that has it first. With an older one My recipes doesn't load and saving fails, and the drafts stay. The list comes in parts of up to 200 recipes; `my-recipes.service.ts` puts them together, because the search on the page looks through all of them.

## Routes

| Path | Page |
| --- | --- |
| `/` | Discover |
| `/search?q=&category=&area=` | Search |
| `/recipes/:id` | Recipe from TheMealDB |
| `/recipes/:id/cook?step=` | Cooking mode |
| `/my-recipes` | Your recipes (sign-in required) |
| `/my-recipes/new` | New recipe |
| `/my-recipes/:id` | Your recipe |
| `/my-recipes/:id/edit` | Edit |
| `/my-recipes/:id/cook?step=` | Cooking mode for your recipe |

Addresses from the old app (`/categories/...`, `/my-recipes/:id/update`, `/about`, `/login`) redirect to their new pages; anything else shows a 404 with a link to Discover.

## Project structure

```
src/app/
  core/      API services, auth guard, drafts, ingredient ticks, i18n, theme
  layout/    app shell (header, footer, phone tab bar), language and theme switchers, profile menu
  pages/     Discover, search, recipe, cooking mode, my recipes and the form, 404
  ui/        buttons, fields, chips, recipe card, skeleton, empty and error states, dialog, toast, icons
src/styles/  design tokens (light and dark) and layout helpers
src/testing/ fakes for TheMealDB, food-api and Auth0
```

## Accessibility

- Text meets WCAG AA contrast in both themes, and controls are at least 44×44px.
- Every flow works from the keyboard: a skip link, visible focus, menus and dialogs from the Angular CDK, and form rows that move with the keyboard.
- Icons without text have labels, and the tab title names the page or the recipe.
- Motion follows `prefers-reduced-motion`.
