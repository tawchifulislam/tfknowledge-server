import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import TopicRequest from '../src/models/TopicRequest.js';
import { saveTopicLink } from '../src/controllers/topicLinkController.js';

const save = async (user, articleUrl) => {
  mock.restoreAll();
  mock.method(TopicRequest, 'findById', () => ({
    select: () => ({ lean: async () => ({ status: 'written', writerId: 'writer' }) }),
  }));
  mock.method(TopicRequest, 'updateOne', async () => ({}));
  const res = { code: 200 };
  res.status = code => ((res.code = code), res);
  res.json = () => res;
  await saveTopicLink({ params: { id: 't1' }, user, body: { articleUrl } }, res);
  return res.code;
};

test('only an admin or the writer can change the link', async () => {
  assert.equal(await save({ id: 'other', role: 'user' }, '/articles/a'), 403);
  assert.equal(await save({ id: 'writer', role: 'user' }, '/articles/a'), 200);
  assert.equal(await save({ id: 'boss', role: 'admin' }, 'https://example.com/a'), 200);
});

test('a writer cannot link outside the site', async () => {
  assert.equal(await save({ id: 'writer', role: 'user' }, 'https://example.com/a'), 400);
});
