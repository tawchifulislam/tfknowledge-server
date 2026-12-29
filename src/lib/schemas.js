import { z } from 'zod';

const objectId = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Invalid ID');

// Plain text only: React escapes text when it renders, so we do NOT
// HTML-escape here (that used to show "&#x27;" for every apostrophe).
const cleanText = value =>
  value
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const text = (field, max) =>
  z
    .string({ error: `${field} is required` })
    .transform(cleanText)
    .refine(v => v.length > 0, `${field} cannot be empty`)
    .refine(v => v.length <= max, `${field} is too long (max ${max} characters)`);

const httpsUrl = z
  .string()
  .max(2048)
  .refine(v => /^https:\/\/[^\s]+$/i.test(v), 'Links and images must start with https://');

export const commentContent = text('Comment', 1000);

export const createCommentSchema = z.object({
  postId: objectId,
  content: commentContent,
  parentCommentId: objectId.nullish(),
});

export const updateCommentSchema = z.object({ content: commentContent });

export const topicRequestSchema = z.object({
  title: text('Title', 150),
  reason: text('Reason', 500),
});

export const topicStatusSchema = z.object({
  status: z.enum(['pending', 'in-progress', 'written']),
  articleUrl: z
    .string()
    .trim()
    .max(500)
    .refine(v => !v || v.startsWith('https://') || v.startsWith('/articles/'), 'Use a full https link')
    .optional(),
});

export const voteSchema = z.object({
  topicRequestId: objectId,
  value: z.union([z.literal(1), z.literal(-1)], {
    error: 'Vote must be 1 or -1',
  }),
});

export const reactionSchema = z.object({
  postId: objectId,
  type: z.enum(['like', 'love', 'insightful', 'curious']).default('like'),
});

const tags = z
  .array(z.string().transform(v => v.trim()).refine(v => v.length > 0 && v.length <= 30, 'Each tag must be 1-30 characters'))
  .transform(list => [...new Set(list)])
  .refine(list => list.length <= 3, 'Use at most 3 tags');

const postShape = {
  title: text('Title', 200),
  content: z.string().min(1, 'Content is required').max(500_000, 'Content is too long'),
  excerpt: text('Excerpt', 200),
  coverImage: httpsUrl.nullish(),
  tags,
  status: z.enum(['draft', 'published']),
  language: z.enum(['bn', 'en']),
};

postShape.sources = z.lazy(() => z.array(sourceSchema).max(40, 'Use at most 40 sources')).optional();

export const createPostSchema = z.object({
  ...postShape,
  tags: tags.default([]),
  coverImage: httpsUrl.nullish(),
  language: postShape.language.default('bn'),
});

export const updatePostSchema = z.object(postShape).partial();

/* ---------------- reader profile, research and reading ---------------- */

// like text(), but an empty value is fine (drafts and optional profile fields)
const looseText = (field, max) =>
  z
    .string({ error: `${field} must be text` })
    .transform(cleanText)
    .refine(v => v.length <= max, `${field} is too long (max ${max} characters)`);

const shortTag = z
  .string()
  .transform(v => v.trim())
  .refine(v => v.length > 0 && v.length <= 30, 'Each tag must be 1-30 characters');

export const profileSchema = z.object({
  fullName: text('Full name', 80),
  photo: httpsUrl.nullish().transform(v => v || null),
  bio: looseText('Bio', 300),
  affiliation: text('Affiliation', 120),
  major: looseText('Subject', 80),
  interests: z
    .array(shortTag)
    .max(8, 'Use at most 8 interests')
    .transform(list => [...new Set(list)]),
  currentlyResearching: looseText('Currently researching', 200),
});

const sourceSchema = z.object({
  title: text('Source title', 200),
  url: z
    .union([httpsUrl, z.literal(''), z.null()])
    .optional()
    .transform(v => v || null),
  kind: z.enum(['primary', 'secondary']),
});

// Drafts may be unfinished: only the title is required.
export const researchDraftSchema = z.object({
  title: text('Title', 200),
  excerpt: looseText('Summary', 200).default(''),
  content: z.string().max(500_000, 'Content is too long').default(''),
  coverImage: httpsUrl.nullish().transform(v => v || null),
  tags: tags.default([]),
  language: z.enum(['bn', 'en']).default('bn'),
  timeframe: looseText('Time period', 80).default(''),
  methodology: looseText('Methodology', 1500).default(''),
  sources: z.array(sourceSchema).max(40, 'Use at most 40 sources').default([]),
  checklist: z
    .object({
      original: z.boolean().default(false),
      sourced: z.boolean().default(false),
      respectful: z.boolean().default(false),
    })
    .default({ original: false, sourced: false, respectful: false }),
});

export const reviewNoteSchema = z.object({
  note: text('Note', 1000),
});

export const readStartSchema = z.object({ postId: objectId });

export const readCompleteSchema = z.object({
  postId: objectId,
  scroll: z.number().min(0).max(1),
});
