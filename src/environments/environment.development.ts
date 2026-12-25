import { AUTH0_AUDIENCE } from './audience';

export const environment = {
  production: false,
  mealDbBaseUrl: 'https://www.themealdb.com/api/json/v1/1',
  myRecipesBaseUrl: 'http://localhost:8080/api',
  auth0: {
    domain: 'dev-cr3yhps5x3dkfvni.us.auth0.com',
    clientId: 'PdKBDfUamHRGwcjT9hJdXCGmBKk3slUo',
    // Access tokens are issued for food-api, which checks this audience.
    audience: AUTH0_AUDIENCE,
  },
};
