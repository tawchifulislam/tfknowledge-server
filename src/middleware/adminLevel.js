import AdminLimit from '../models/AdminLimit.js';
import Comment from '../models/Comment.js';
import Post from '../models/Post.js';
import TopicRequest from '../models/TopicRequest.js';

export const isLimited = async user =>
  user.role === 'admin' && !!(await AdminLimit.exists({ userId: user.id }));

export const requireMainAdmin = async (req, res, next) => {
  if (await isLimited(req.user)) return res.status(403).json({ message: 'Forbidden' });
  next();
};

// lets a second-level admin act only on what passes the check
const limitTo = (Model, fields, allowed) => async (req, res, next) => {
  if (!(await isLimited(req.user))) return next();
  const doc = await Model.findById(req.params.id).select(fields).lean();
  if (!doc) return res.status(404).json({ message: 'Not found' });
  if (allowed(doc, req.user.id)) return next();
  res.status(403).json({ message: 'You can only do this with your own work.' });
};
const same = (a, b) => String(a) === b;

// their own articles, and reader articles that are waiting for review
export const ownPostOnly = limitTo(Post, 'authorId kind status',
  (p, me) => same(p.authorId, me) || (p.kind === 'research' && p.status === 'pending'));
export const ownDraftOnly = limitTo(Post, 'authorId status', (p, me) => same(p.authorId, me) && p.status === 'draft');
export const ownCommentOnly = limitTo(Comment, 'authorId', (c, me) => same(c.authorId, me));
export const ownTopicOnly = limitTo(TopicRequest, 'requestedBy', (t, me) => same(t.requestedBy, me));
