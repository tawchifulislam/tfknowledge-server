import Vote from '../models/Vote.js';
import TopicRequest from '../models/TopicRequest.js';

// Safety net used only if two taps race: counts every vote from scratch.
const recalculateScore = async topicRequestId => {
  const [row] = await Vote.aggregate([
    { $match: { topicRequestId } },
    { $group: { _id: null, score: { $sum: '$value' } } },
  ]);
  const score = row ? row.score : 0;
  await TopicRequest.findByIdAndUpdate(topicRequestId, { voteScore: score });
  return score;
};

export const castVote = async (req, res) => {
  const { topicRequestId, value } = req.body;
  const userId = req.user.id;

  const exists = await TopicRequest.exists({ _id: topicRequestId });
  if (!exists) {
    return res.status(404).json({ message: 'Topic request not found' });
  }

  const existing = await Vote.findOne({ topicRequestId, userId });

  let delta;
  let myVote = value;

  try {
    if (!existing) {
      await Vote.create({ topicRequestId, userId, value });
      delta = value;
    } else if (existing.value === value) {
      await existing.deleteOne();
      delta = -value;
      myVote = 0;
    } else {
      existing.value = value;
      await existing.save();
      delta = value * 2;
    }
  } catch (error) {
    if (error.code === 11000) {
      const voteScore = await recalculateScore(topicRequestId);
      return res.json({ voteScore, myVote: value });
    }
    throw error;
  }

  // one atomic update, so simultaneous votes cannot overwrite each other
  const updated = await TopicRequest.findByIdAndUpdate(
    topicRequestId,
    { $inc: { voteScore: delta } },
    { new: true },
  )
    .select('voteScore')
    .lean();

  res.json({ voteScore: updated.voteScore, myVote });
};

export const getUserVote = async (req, res) => {
  const { topicRequestId } = req.params;

  const vote = await Vote.findOne({ topicRequestId, userId: req.user.id });
  res.json({ value: vote ? vote.value : 0 });
};
