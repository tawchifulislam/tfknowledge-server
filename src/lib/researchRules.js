import { htmlToText } from './sanitizeHtml.js';

// Only what is truly needed to send an article for review. Everything else
// (sources, method, tags, a cover) is encouraged in the editor but never
// required. A person reads every article before it goes live anyway.
export const RULES = {
  minWords: 100,
  maxPendingPerReader: 3,
  maxOpenPerReader: 12,
};

export const countWords = html => {
  const text = htmlToText(html);
  return text ? text.split(' ').filter(Boolean).length : 0;
};

// A summary taken from the first lines, used when the author leaves it empty
export const deriveExcerpt = html => {
  const text = htmlToText(html);
  if (text.length <= 180) return text;
  const cut = text.slice(0, 180);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 100 ? cut.slice(0, lastSpace) : cut).trim()}…`;
};

// Returns a list of plain sentences describing what is still missing.
export const findProblems = (post, profile) => {
  const problems = [];

  if (!profile?.fullName) {
    problems.push('Add your full name to your profile first.');
  }
  if (!profile?.affiliation) {
    problems.push('Add your affiliation to your profile first.');
  }
  if (!post.title || post.title.trim().length < 5) {
    problems.push('Add a title.');
  }
  if (countWords(post.content) < RULES.minWords) {
    problems.push(`The article needs at least ${RULES.minWords} words.`);
  }

  return problems;
};
