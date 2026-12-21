import Read from '../models/Read.js';
import Post from '../models/Post.js';
import { READER_TIERS, newlyEarned } from '../lib/badges.js';

const MIN_SCROLL = 0.7;

// How long a real read of this post takes at least, worked out on the server
// from the moment the reader opened it. 35% of the estimated reading time,
// but never under 20 seconds or over 150.
const secondsNeeded = readingMinutes =>
  Math.min(150, Math.max(20, Math.round((readingMinutes || 1) * 60 * 0.35)));

export const startRead = async (req, res) => {
  const { postId } = req.body;

  const post = await Post.findOne({ _id: postId, status: 'published' })
    .select('authorId')
    .lean();
  if (!post) return res.status(404).json({ message: 'Article not found' });

  // reading your own article earns nothing
  if (String(post.authorId) === req.user.id) {
    return res.json({ tracking: false });
  }

  try {
    await Read.updateOne(
      { userId: req.user.id, postId },
      { $setOnInsert: { startedAt: new Date(), status: 'started' } },
      { upsert: true },
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
  }

  res.json({ tracking: true });
};

export const completeRead = async (req, res) => {
  const { postId, scroll } = req.body;
  const userId = req.user.id;

  const read = await Read.findOne({ userId, postId });
  if (!read) {
    return res.status(400).json({ message: 'Open the article first' });
  }
  if (read.status === 'completed') {
    return res.json({ counted: false, already: true });
  }
  if (scroll < MIN_SCROLL) {
    return res.json({ counted: false, reason: 'scroll' });
  }

  const post = await Post.findOne({ _id: postId, status: 'published' })
    .select('readingMinutes')
    .lean();
  if (!post) return res.status(404).json({ message: 'Article not found' });

  const needed = secondsNeeded(post.readingMinutes);
  const elapsed = (Date.now() - read.startedAt.getTime()) / 1000;
  if (elapsed < needed) {
    return res.json({
      counted: false,
      reason: 'too_fast',
      retryAfter: Math.ceil(needed - elapsed),
    });
  }

  // atomic: two tabs finishing together still count once
  const updated = await Read.findOneAndUpdate(
    { _id: read._id, status: 'started' },
    { $set: { status: 'completed', completedAt: new Date() } },
  );
  if (!updated) return res.json({ counted: false, already: true });

  const total = await Read.countDocuments({ userId, status: 'completed' });

  res.json({
    counted: true,
    total,
    newBadges: newlyEarned(READER_TIERS, total - 1, total),
  });
};
