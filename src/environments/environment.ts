export const environment = {
  production: true,
  mealDbBaseUrl: 'https://www.themealdb.com/api/json/v1/1',
  // Relative path: Vercel forwards /api to food-api on Render (see vercel.json).
  myRecipesBaseUrl: '/api',
  auth0: {
    domain: 'dev-cr3yhps5x3dkfvni.us.auth0.com',
    clientId: 'PdKBDfUamHRGwcjT9hJdXCGmBKk3slUo',
  },
};
