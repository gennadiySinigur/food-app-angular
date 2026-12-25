import { AUTH0_AUDIENCE } from './audience';

export const environment = {
  production: true,
  mealDbBaseUrl: 'https://www.themealdb.com/api/json/v1/1',
  // Relative path: Vercel forwards /api to food-api on Render (see vercel.ts).
  myRecipesBaseUrl: '/api',
  auth0: {
    domain: 'dev-cr3yhps5x3dkfvni.us.auth0.com',
    clientId: 'PdKBDfUamHRGwcjT9hJdXCGmBKk3slUo',
    // Access tokens are issued for food-api, which checks this audience.
    audience: AUTH0_AUDIENCE,
  },
};
