import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import AdminLimit from '../src/models/AdminLimit.js';
import Post from '../src/models/Post.js';
import { ownPostOnly, requireMainAdmin } from '../src/middleware/adminLevel.js';

const run = async (guard, limited, post) => {
  mock.restoreAll();
  mock.method(AdminLimit, 'exists', async () => limited);
  mock.method(Post, 'findById', () => ({ select: () => ({ lean: async () => post }) }));
  let passed = false;
  const res = { status: () => res, json: () => res };
  await guard({ params: { id: 'p' }, user: { id: 'me', role: 'admin' } }, res, () => (passed = true));
  return passed;
};

test('only main admins manage the team', async () => {
  assert.equal(await run(requireMainAdmin, false), true);
  assert.equal(await run(requireMainAdmin, true), false);
});

test('a second-level admin edits only own work and pending reviews', async () => {
  assert.equal(await run(ownPostOnly, true, { authorId: 'other', kind: 'article', status: 'published' }), false);
  assert.equal(await run(ownPostOnly, true, { authorId: 'me', kind: 'article', status: 'published' }), true);
  assert.equal(await run(ownPostOnly, true, { authorId: 'other', kind: 'research', status: 'pending' }), true);
});
