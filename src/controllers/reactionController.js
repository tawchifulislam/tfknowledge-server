import mongoose from 'mongoose';
import Reaction from '../models/Reaction.js';
import Post from '../models/Post.js';

export const toggleReaction = async (req, res) => {
  const { postId, type } = req.body;
  const userId = req.user.id;

  const exists = await Post.exists({ _id: postId, status: 'published' });
  if (!exists) {
    return res.status(404).json({ message: 'Article not found' });
  }

  const existing = await Reaction.findOne({ postId, userId });

  if (!existing) {
    try {
      const reaction = await Reaction.create({ postId, userId, type });
      return res.status(201).json({ action: 'added', reaction });
    } catch (error) {
      // two quick taps can race: the unique index keeps only one reaction
      if (error.code === 11000) return res.json({ action: 'added' });
      throw error;
    }
  }

  if (existing.type === type) {
    await existing.deleteOne();
    return res.json({ action: 'removed' });
  }

  existing.type = type;
  await existing.save();
  return res.json({ action: 'updated', reaction: existing });
};

export const getPostReactions = async (req, res) => {
  const { postId } = req.params;

  const [grouped, mine] = await Promise.all([
    Reaction.aggregate([
      { $match: { postId: new mongoose.Types.ObjectId(postId) } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
    req.user
      ? Reaction.findOne({ postId, userId: req.user.id }).select('type').lean()
      : null,
  ]);

  const counts = Object.fromEntries(grouped.map(g => [g._id, g.count]));
  const total = grouped.reduce((sum, g) => sum + g.count, 0);

  res.json({ counts, total, userReaction: mine ? mine.type : null });
};
