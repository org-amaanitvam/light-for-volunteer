import * as dotenv from 'dotenv';
import * as path from 'path';

/**
 * Loads `.env` before anything else runs. This module is imported FIRST by
 * `app.module.ts`, `data-source.ts` and the seed scripts so that decorator-time
 * configuration (e.g. `@Throttle` limits on the auth controller) sees the values.
 *
 * Production URL defaults are loaded first in production. Then the
 * current directory's `.env` and the repo root `.env` are loaded.
 * dotenv does not overwrite variables that are already set (e.g. in CI).
 */
const candidates = [
  ...(process.env.NODE_ENV === 'production'
    ? [
        path.resolve(process.cwd(), '.env.production'),
        path.resolve(process.cwd(), 'backend/api/.env.production'),
      ]
    : []),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
];

for (const candidate of candidates) {
  dotenv.config({ path: candidate });
}
