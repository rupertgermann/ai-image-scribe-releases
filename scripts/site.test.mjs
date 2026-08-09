import assert from 'node:assert/strict';
import test from 'node:test';

import { validateSite } from './validate-site.mjs';

test('the public product and support site satisfies its release contract', () => {
  assert.deepEqual(validateSite(), { pages: 2, requiredExternalLinks: 3, screenshots: 4 });
});
