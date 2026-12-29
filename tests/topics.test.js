import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleTopics } from '../src/lib/topicVisibility.js';
import { topicStatusSchema } from '../src/lib/schemas.js';

test('published requests stay for exactly three days', () => {
  const now = Date.UTC(2027, 0, 10);
  const cutoff = visibleTopics(now).$or[1].writtenAt.$gt;
  assert.equal((now - cutoff.getTime()) / 86400000, 3);
});

test('the article link must be https or an article page', () => {
  const ok = url => topicStatusSchema.safeParse({ status: 'written', articleUrl: url }).success;
  assert.equal(ok('/articles/abc'), true);
  assert.equal(ok('https://example.com/a'), true);
  assert.equal(ok('javascript:alert(1)'), false);
});
