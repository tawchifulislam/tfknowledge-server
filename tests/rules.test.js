import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES, countWords, deriveExcerpt, findProblems } from '../src/lib/researchRules.js';
import { createPostSchema, profileSchema } from '../src/lib/schemas.js';

const profile = { fullName: 'Reader', affiliation: 'College' };
const content = `<p>${'শব্দ '.repeat(RULES.minWords)}</p>`;

test('a complete article has no problems', () => {
  assert.deepEqual(findProblems({ title: 'A good title', content }, profile), []);
});

test('name, affiliation, title and length are all required', () => {
  assert.equal(findProblems({ title: 'abc', content: '<p>short</p>' }, {}).length, 4);
});

test('words are counted without HTML and the excerpt stays short', () => {
  assert.equal(countWords('<p>one <strong>two</strong></p><p>three</p>'), 3);
  assert.ok(deriveExcerpt(content).length <= 200);
});

test('a profile cannot be saved without an affiliation', () => {
  assert.equal(profileSchema.safeParse({ fullName: 'Reader', affiliation: '' }).success, false);
});

test('sources survive validation on editor articles', () => {
  const result = createPostSchema.safeParse({
    title: 'Test title',
    excerpt: 'Short',
    content: '<p>Text</p>',
    status: 'draft',
    tags: [],
    sources: [{ title: 'Book', url: '', kind: 'secondary' }],
  });
  assert.equal(result.success, true);
  assert.equal(result.data.sources[0].title, 'Book');
});
