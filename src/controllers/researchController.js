import Post from '../models/Post.js';
import Profile from '../models/Profile.js';
import { generateUniqueSlug } from '../lib/generateSlug.js';
import {
  sanitizePostHtml,
  calcReadingMinutes,
} from '../lib/sanitizeHtml.js';
import { RULES, findProblems, deriveExcerpt } from '../lib/researchRules.js';

const EDITABLE = ['draft', 'changes_requested'];

const ownResearch = (req, extra = {}) => ({
  _id: req.params.id,
  authorId: req.user.id,
  kind: 'research',
  ...extra,
});

const applyBody = (post, body) => {
  const content = sanitizePostHtml(body.content);
  post.title = body.title;
  post.content = content;
  // no summary written? take it from the first lines
  post.excerpt = body.excerpt || deriveExcerpt(content);
  post.coverImage = body.coverImage;
  post.tags = body.tags;
  post.language = body.language;
  post.readingMinutes = calcReadingMinutes(content);
  post.research = {
    timeframe: body.timeframe,
    methodology: body.methodology,
    sources: body.sources,
    checklist: body.checklist,
  };
};

// The same numbers the editor shows, so the checklist on screen can never
// disagree with what the server enforces.
export const getCriteria = (req, res) => {
  res.json({ rules: RULES });
};

/* ------------------------------ reader ------------------------------ */

export const listMyResearch = async (req, res) => {
  const items = await Post.find({ authorId: req.user.id, kind: 'research' })
    .sort({ updatedAt: -1 })
    .select(
      'title slug excerpt coverImage language status updatedAt submittedAt publishedAt reviewNote readingMinutes requestId',
    )
    .lean();

  res.json(items);
};

export const getMyResearch = async (req, res) => {
  const post = await Post.findOne(ownResearch(req)).lean();
  if (!post) return res.status(404).json({ message: 'Article not found' });
  res.json(post);
};

export const createResearch = async (req, res) => {
  const open = await Post.countDocuments({
    authorId: req.user.id,
    kind: 'research',
    status: { $in: ['draft', 'changes_requested', 'pending'] },
  });
  if (open >= RULES.maxOpenPerReader) {
    return res.status(429).json({
      message: `You can keep up to ${RULES.maxOpenPerReader} unfinished articles at a time. Finish or delete one first.`,
    });
  }

  const profile = await Profile.findOne({ userId: req.user.id })
    .select('fullName')
    .lean();

  const post = new Post({
    slug: await generateUniqueSlug(req.body.title),
    kind: 'research',
    status: 'draft',
    authorId: req.user.id,
    authorName: profile?.fullName || req.user.name || '',
  });
  applyBody(post, req.body);
  await post.save();

  res.status(201).json(post);
};

export const updateResearch = async (req, res) => {
  const post = await Post.findOne(ownResearch(req));
  if (!post) return res.status(404).json({ message: 'Article not found' });

  if (!EDITABLE.includes(post.status)) {
    return res.status(409).json({
      message: 'This article is under review or already published, so it cannot be edited here.',
    });
  }

  applyBody(post, req.body);
  await post.save();
  res.json(post);
};

export const submitResearch = async (req, res) => {
  const post = await Post.findOne(ownResearch(req));
  if (!post) return res.status(404).json({ message: 'Article not found' });

  if (!EDITABLE.includes(post.status)) {
    return res.status(409).json({ message: 'This article was already submitted.' });
  }

  const pending = await Post.countDocuments({
    authorId: req.user.id,
    kind: 'research',
    status: 'pending',
  });
  if (pending >= RULES.maxPendingPerReader) {
    return res.status(429).json({
      message: `You already have ${RULES.maxPendingPerReader} articles waiting for review. Please wait for a decision first.`,
    });
  }

  if (!post.coverImage) {
    return res.status(400).json({ message: 'Add a cover image before sending.' });
  }

  const profile = await Profile.findOne({ userId: req.user.id }).lean();
  const problems = findProblems(post.toObject(), profile);
  if (problems.length > 0) {
    return res.status(400).json({ message: problems[0], problems });
  }

  if (!post.excerpt) post.excerpt = deriveExcerpt(post.content);

  post.status = 'pending';
  post.submittedAt = new Date();
  post.reviewNote = '';
  post.authorName = profile.fullName;
  await post.save();

  res.json(post);
};

export const withdrawResearch = async (req, res) => {
  const post = await Post.findOneAndUpdate(
    ownResearch(req, { status: 'pending' }),
    { $set: { status: 'draft', submittedAt: null } },
    { new: true },
  );
  if (!post) {
    return res.status(404).json({ message: 'No pending article to withdraw' });
  }
  res.json(post);
};

export const deleteResearch = async (req, res) => {
  const post = await Post.findOneAndDelete(
    ownResearch(req, { status: { $in: EDITABLE } }),
  );
  if (!post) {
    return res.status(404).json({
      message: 'Article not found, or it is already published and cannot be deleted here.',
    });
  }
  res.json({ message: 'Article deleted' });
};

/* ------------------------------ admin ------------------------------ */

export const listPending = async (req, res) => {
  const items = await Post.find({ kind: 'research', status: 'pending' })
    .sort({ submittedAt: 1 })
    .select(
      'title slug excerpt authorId authorName language submittedAt readingMinutes tags',
    )
    .lean();

  res.json(items);
};

export const getForReview = async (req, res) => {
  const post = await Post.findOne({ _id: req.params.id, kind: 'research' }).lean();
  if (!post) return res.status(404).json({ message: 'Article not found' });

  const author = await Profile.findOne({ userId: post.authorId })
    .select('fullName photo bio affiliation major interests currentlyResearching')
    .lean();

  res.json({ post, author });
};

export const approveResearch = async (req, res) => {
  const post = await Post.findOne({
    _id: req.params.id,
    kind: 'research',
    status: 'pending',
  });
  if (!post) {
    return res.status(404).json({ message: 'No pending article with this id' });
  }

  const profile = await Profile.findOne({ userId: post.authorId })
    .select('fullName')
    .lean();

  post.status = 'published';
  post.publishedAt = new Date();
  post.reviewedAt = new Date();
  post.reviewNote = '';
  post.content = sanitizePostHtml(post.content);
  if (profile?.fullName) post.authorName = profile.fullName;
  await post.save();

  res.json(post);
};

export const requestChanges = async (req, res) => {
  const post = await Post.findOneAndUpdate(
    { _id: req.params.id, kind: 'research', status: 'pending' },
    {
      $set: {
        status: 'changes_requested',
        reviewNote: req.body.note,
        reviewedAt: new Date(),
      },
    },
    { new: true },
  );
  if (!post) {
    return res.status(404).json({ message: 'No pending article with this id' });
  }
  res.json(post);
};
