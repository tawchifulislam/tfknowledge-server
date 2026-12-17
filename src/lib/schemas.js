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
  .refine(v => /^https:\/\/[^\s]+$/i.test(v), 'Image must be an https URL');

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
  .max(10, 'Use at most 10 tags')
  .transform(list => [...new Set(list)]);

const postShape = {
  title: text('Title', 200),
  content: z.string().min(1, 'Content is required').max(500_000, 'Content is too long'),
  excerpt: text('Excerpt', 200),
  coverImage: httpsUrl.nullish(),
  tags,
  status: z.enum(['draft', 'published']),
  language: z.enum(['bn', 'en']),
};

export const createPostSchema = z.object({
  ...postShape,
  tags: tags.default([]),
  coverImage: httpsUrl.nullish(),
  language: postShape.language.default('bn'),
});

export const updatePostSchema = z.object(postShape).partial();
