import { routes, type VercelConfig } from '@vercel/config/v1';

/**
 * Production talks to the live API. Preview deployments (pull requests and the
 * redesign branch) talk to the staging API, which runs the food-api redesign
 * branch on its own database, so testing never touches live data.
 */
const PRODUCTION_API = 'https://food-api-42eh.onrender.com';
const STAGING_API = 'https://food-api-redesign.onrender.com';

const api =
  process.env['VERCEL_ENV'] === 'preview' ? STAGING_API : PRODUCTION_API;

export const config: VercelConfig = {
  framework: 'angular',
  // Each API accepts only tokens issued for its own Auth0 audience, so previews
  // have their own build. Vercel wants a constant here: the shell fills it in.
  buildCommand:
    'npm run build:${VERCEL_ENV:-production} && npm run check:audience',
  outputDirectory: 'dist/zest-kitchen/browser',
  rewrites: [
    routes.rewrite('/api/:path*', `${api}/api/:path*`),
    routes.rewrite('/(.*)', '/index.html'),
  ],
};
