import test, { beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import Post from '../src/models/Post.js';
import Profile from '../src/models/Profile.js';
import TopicRequest from '../src/models/TopicRequest.js';
import { claimTopic } from '../src/controllers/claimController.js';

// the database is replaced by simple stand-ins
let held, open, topic, created;
beforeEach(() => {
  held = 0;
  open = 0;
  created = null;
  topic = { _id: 't1', title: 'A requested topic', claimedUntil: null };
  mock.restoreAll();
  mock.method(TopicRequest, 'countDocuments', async () => held);
  mock.method(TopicRequest, 'findOneAndUpdate', async () => topic);
  mock.method(TopicRequest, 'updateOne', async () => ({}));
  mock.method(Profile, 'findOne', () => ({ select: () => ({ lean: async () => ({ fullName: 'Reader' }) }) }));
  mock.method(Post, 'findOne', async () => null);
  mock.method(Post, 'exists', async () => null);
  mock.method(Post, 'countDocuments', async () => open);
  mock.method(Post, 'create', async data => (created = { _id: 'd1', ...data }));
});

const call = async (role = 'user') => {
  const res = { code: 200 };
  res.status = code => ((res.code = code), res);
  res.json = body => ((res.body = body), res);
  await claimTopic({ params: { id: 't1' }, user: { id: 'u1', role } }, res);
  return res;
};

test('a reader gets the topic for seven days, with a draft', async () => {
  const res = await call();
  assert.equal(res.code, 200);
  assert.equal(res.body.draftId, 'd1');
  assert.equal(created.requestId, 't1');
  const days = (res.body.claim.until - Date.now()) / 86400000;
  assert.ok(days > 6.9 && days <= 7);
});

test('admins cannot reserve topics', async () => {
  assert.equal((await call('admin')).code, 403);
});

test('a third reservation is refused', async () => {
  held = 2;
  assert.equal((await call()).code, 429);
});

test('a topic taken by someone else is refused', async () => {
  topic = null;
  assert.equal((await call()).code, 409);
});

test('the unfinished draft limit applies to reservations', async () => {
  open = 12;
  assert.equal((await call()).code, 429);
  assert.equal(created, null);
});
