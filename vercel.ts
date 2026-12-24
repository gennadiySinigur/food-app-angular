import { routes, type VercelConfig } from '@vercel/config/v1';

/**
 * Production talks to the live API. Preview deployments (pull requests and the
 * redesign branch) talk to the staging API, which runs the food-api redesign
 * branch on its own database, so testing never touches live data. The build
 * follows the API: each one accepts only tokens issued for its own audience.
 */
const PRODUCTION_API = 'https://food-api-42eh.onrender.com';
const STAGING_API = 'https://food-api-redesign.onrender.com';

const staging = process.env['VERCEL_ENV'] === 'preview';
const api = staging ? STAGING_API : PRODUCTION_API;

export const config: VercelConfig = {
  framework: 'angular',
  buildCommand: `npm run ${staging ? 'build:staging' : 'build'} && npm run check:audience`,
  outputDirectory: 'dist/zest-kitchen/browser',
  rewrites: [
    routes.rewrite('/api/:path*', `${api}/api/:path*`),
    routes.rewrite('/(.*)', '/index.html'),
  ],
};
