import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import Reaction from '../models/Reaction.js';
import { generateUniqueSlug } from '../lib/generateSlug.js';
import Profile from '../models/Profile.js';
import { statsFor } from './profileController.js';
import { computeBadges } from '../lib/badges.js';
import { sanitizePostHtml, htmlToText, calcReadingMinutes } from '../lib/sanitizeHtml.js';

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const asText = (value, max) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

export const createPost = async (req, res) => {
  const { title, content, excerpt, coverImage, tags, status, language } =
    req.body;

  const cleanContent = sanitizePostHtml(content);
  if (!htmlToText(cleanContent)) {
    return res.status(400).json({ message: 'Content cannot be empty' });
  }

  const slug = await generateUniqueSlug(title);

  const post = await Post.create({
    title,
    slug,
    content: cleanContent,
    excerpt,
    coverImage: coverImage || null,
    tags,
    status,
    language,
    kind: 'article',
    research: { sources: req.body.sources || [] },
    readingMinutes: calcReadingMinutes(cleanContent),
    authorId: req.user.id,
    publishedAt: status === 'published' ? new Date() : null,
  });

  res.status(201).json(post);
};

export const getAllPosts = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(1, parseInt(req.query.limit, 10) || 9), 50);
  const tag = asText(req.query.tag, 30);
  const q = asText(req.query.q, 80);

  const kind = asText(req.query.kind, 10);

  const filter = { status: 'published' };
  if (tag) filter.tags = tag;
  // "essays" also matches older posts that were saved before kinds existed
  if (kind === 'research') filter.kind = 'research';
  if (kind === 'article') filter.kind = { $ne: 'research' };
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: pattern }, { excerpt: pattern }, { tags: pattern }];
  }

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .sort({ publishedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select(
        'title slug excerpt coverImage tags language publishedAt readingMinutes kind authorName authorId',
      )
      .lean(),
    Post.countDocuments(filter),
  ]);

  res.json({
    posts,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    currentPage: page,
  });
};

export const getTags = async (req, res) => {
  const rows = await Post.aggregate([
    { $match: { status: 'published' } },
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: 100 },
  ]);

  res.json(rows.map(r => ({ tag: r._id, count: r.count })));
};

export const getAllPostsForAdmin = async (req, res) => {
  const posts = await Post.find()
    .sort({ createdAt: -1 })
    .select(
      'title slug status kind authorName coverImage language createdAt publishedAt submittedAt',
    )
    .lean();

  res.json(posts);
};

export const getPostById = async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    return res.status(404).json({ message: 'Article not found' });
  }

  res.json(post);
};

export const getPostBySlug = async (req, res) => {
  const post = await Post.findOne({
    slug: String(req.params.slug),
    status: 'published',
  })
    .select('-reviewNote -reviewedAt -submittedAt')
    .lean();

  if (!post) {
    return res.status(404).json({ message: 'Article not found' });
  }

  // reader research carries its author's public profile
  let author = null;
  if (post.kind === 'research') {
    const [profile, stats] = await Promise.all([
      Profile.findOne({ userId: post.authorId })
        .select('fullName photo bio affiliation major interests currentlyResearching')
        .lean(),
      statsFor(post.authorId),
    ]);
    author = {
      badges: computeBadges(stats).earned,
      id: String(post.authorId),
      fullName: profile?.fullName || post.authorName || '',
      photo: profile?.photo || null,
      affiliation: profile?.affiliation || '',
      major: profile?.major || '',
      bio: profile?.bio || '',
      interests: profile?.interests || [],
      currentlyResearching: profile?.currentlyResearching || '',
      hasProfile: Boolean(profile?.fullName),
    };
  }

  res.json({ ...post, author });
};

export const updatePost = async (req, res) => {
  const { title, content, excerpt, coverImage, tags, status, language } =
    req.body;

  const post = await Post.findById(req.params.id);
  if (!post) {
    return res.status(404).json({ message: 'Article not found' });
  }

  // The slug stays the same when the title changes, so shared links and
  // search results keep working.
  if (title !== undefined) post.title = title;
  if (excerpt !== undefined) post.excerpt = excerpt;
  if (coverImage !== undefined) post.coverImage = coverImage || null;
  if (tags !== undefined) post.tags = tags;
  if (language !== undefined) post.language = language;
  if (req.body.sources !== undefined) post.set('research.sources', req.body.sources);

  if (content !== undefined) {
    const cleanContent = sanitizePostHtml(content);
    if (!htmlToText(cleanContent)) {
      return res.status(400).json({ message: 'Content cannot be empty' });
    }
    post.content = cleanContent;
    post.readingMinutes = calcReadingMinutes(cleanContent);
  }

  if (status && status !== post.status) {
    post.status = status;
    if (status === 'published' && !post.publishedAt) {
      post.publishedAt = new Date();
    }
  }

  await post.save();
  res.json(post);
};

export const deletePost = async (req, res) => {
  const post = await Post.findByIdAndDelete(req.params.id);
  if (!post) {
    return res.status(404).json({ message: 'Article not found' });
  }

  // no orphaned comments or likes left behind
  await Promise.all([
    Comment.deleteMany({ postId: post._id }),
    Reaction.deleteMany({ postId: post._id }),
  ]);

  res.json({ message: 'Article deleted' });
};
