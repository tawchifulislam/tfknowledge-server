import { htmlToText } from './sanitizeHtml.js';

// The quality checks for reader research. They are about substance, not about
// opinions: any topic is welcome as long as the work shows how it was made.
export const RULES = {
  minWords: 300,
  minSources: 3,
  minSummaryChars: 30,
  minMethodologyChars: 40,
  minTimeframeChars: 2,
  minTags: 1,
  maxPendingPerReader: 3,
  maxOpenPerReader: 12,
};

export const CHECKLIST_KEYS = ['original', 'sourced', 'respectful'];

export const countWords = html => {
  const text = htmlToText(html);
  return text ? text.split(' ').filter(Boolean).length : 0;
};

// Returns a list of plain sentences describing what is still missing.
export const findProblems = (post, profile) => {
  const problems = [];
  const r = post.research || {};

  if (!profile?.fullName || !profile?.bio) {
    problems.push('Complete your profile (full name and short bio) first.');
  }
  if (!post.title || post.title.trim().length < 5) {
    problems.push('Add a title.');
  }
  if (!post.excerpt || post.excerpt.trim().length < RULES.minSummaryChars) {
    problems.push(`Write a summary of at least ${RULES.minSummaryChars} characters.`);
  }
  if (countWords(post.content) < RULES.minWords) {
    problems.push(`The article needs at least ${RULES.minWords} words.`);
  }
  if ((post.tags || []).length < RULES.minTags) {
    problems.push('Add at least one tag.');
  }
  if (!r.timeframe || r.timeframe.trim().length < RULES.minTimeframeChars) {
    problems.push('State the time period or context the article covers.');
  }
  if (!r.methodology || r.methodology.trim().length < RULES.minMethodologyChars) {
    problems.push('Add a short note on how you researched this.');
  }
  if ((r.sources || []).length < RULES.minSources) {
    problems.push(`List at least ${RULES.minSources} sources.`);
  }
  for (const key of CHECKLIST_KEYS) {
    if (!r.checklist?.[key]) {
      problems.push('Tick all three confirmations at the end.');
      break;
    }
  }

  return problems;
};
