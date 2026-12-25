/**
 * Fails the build when the site would ask Auth0 for tokens of one food-api while
 * vercel.ts forwards /api to the other. Run it after a build, with the same
 * VERCEL_ENV: Vercel does so on every deployment, CI for both environments.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { config } from '../vercel.ts';

const LIVE = {
  api: 'https://food-api-42eh.onrender.com',
  audience: 'https://food-api',
};
const STAGING = {
  api: 'https://food-api-redesign.onrender.com',
  audience: 'https://food-api-staging',
};

const expected = process.env.VERCEL_ENV === 'preview' ? STAGING : LIVE;
const problems = [];

const target = config.rewrites?.find(({ source }) =>
  source.startsWith('/api/'),
)?.destination;
if (!target?.startsWith(`${expected.api}/`)) {
  problems.push(`/api goes to ${target}, expected ${expected.api}`);
}

const folder = config.outputDirectory;
const scripts = (await readdir(folder, { recursive: true })).filter((name) =>
  name.endsWith('.js'),
);
const sources = await Promise.all(
  scripts.map((name) => readFile(join(folder, name), 'utf8')),
);
const audiences = new Set(
  sources.flatMap((source) => source.match(/https:\/\/food-api[\w.-]*/g) ?? []),
);
if (audiences.size !== 1 || !audiences.has(expected.audience)) {
  problems.push(
    `tokens are for ${[...audiences].join(', ') || 'no audience'}, expected ${expected.audience}`,
  );
}

if (problems.length > 0) {
  console.error(`Wrong food-api in this build:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(
  `/api goes to ${expected.api}, tokens are for ${expected.audience}`,
);
