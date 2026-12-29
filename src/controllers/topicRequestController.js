import TopicRequest from '../models/TopicRequest.js';
import Vote from '../models/Vote.js';

const MAX_PENDING_PER_USER = 10;

import { canEditLink } from './topicLinkController.js';
import { visibleTopics } from '../lib/topicVisibility.js';

export const createTopicRequest = async (req, res) => {
  const { title, reason } = req.body;

  const pending = await TopicRequest.countDocuments({
    requestedBy: req.user.id,
    status: 'pending',
  });
  if (pending >= MAX_PENDING_PER_USER) {
    return res.status(429).json({
      message: `You already have ${MAX_PENDING_PER_USER} requests waiting. Please wait for some to be picked up.`,
    });
  }

  const topic = await TopicRequest.create({
    title,
    reason,
    requestedBy: req.user.id,
    requestedByName: req.user.role === 'admin' ? 'Editor' : req.user.name,
  });

  const { requestedBy, ...rest } = topic.toObject();
  res.status(201).json({ ...rest, isMine: true, myVote: 0 });
};

// One response carries each request together with the visitor's own vote,
// so the page needs a single call instead of one call per card.
export const getAllTopicRequests = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(1, parseInt(req.query.limit, 10) || 20), 50);

  const [topics, total] = await Promise.all([
    TopicRequest.find(visibleTopics())
      .sort({ voteScore: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('+claimedBy +writerId')
      .lean(),
    TopicRequest.countDocuments(visibleTopics()),
  ]);

  let myVotes = {};
  if (req.user && topics.length > 0) {
    const votes = await Vote.find({
      userId: req.user.id,
      topicRequestId: { $in: topics.map(t => t._id) },
    })
      .select('topicRequestId value')
      .lean();
    myVotes = Object.fromEntries(
      votes.map(v => [v.topicRequestId.toString(), v.value]),
    );
  }

  res.json({
    topics: topics.map(({ requestedBy, claimedBy, claimedByName, claimedUntil, writerId, ...t }) => ({
      ...t,
      canEditLink: canEditLink({ writerId, claimedBy }, req.user),
      claim:
        claimedUntil > new Date()
          ? { name: claimedByName, until: claimedUntil, mine: !!req.user && String(claimedBy) === req.user.id }
          : null,
      isMine: !!req.user && requestedBy.toString() === req.user.id,
      myVote: myVotes[t._id.toString()] ?? 0,
    })),
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    currentPage: page,
  });
};

export const getMyTopicRequests = async (req, res) => {
  const topics = await TopicRequest.find({ requestedBy: req.user.id })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json(topics);
};

export const updateTopicStatus = async (req, res) => {
  const { status, articleUrl } = req.body;
  const current = await TopicRequest.findById(req.params.id).select('status writtenAt').lean();
  const written = status === 'written';
  const changes = {
    status,
    // saving a link later must not restart the three days
    writtenAt: written ? (current?.status === 'written' && current.writtenAt) || new Date() : null,
    ...(written ? articleUrl !== undefined && { articleUrl } : { articleUrl: '' }),
  };
  const topic = await TopicRequest.findByIdAndUpdate(req.params.id, changes, { new: true, runValidators: true });

  if (!topic) {
    return res.status(404).json({ message: 'Topic request not found' });
  }

  res.json(topic);
};

export const deleteTopicRequest = async (req, res) => {
  const topic = await TopicRequest.findById(req.params.id);

  if (!topic) {
    return res.status(404).json({ message: 'Topic request not found' });
  }

  const isOwner = topic.requestedBy.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  await Promise.all([
    topic.deleteOne(),
    Vote.deleteMany({ topicRequestId: topic._id }),
  ]);

  res.json({ message: 'Topic request deleted' });
};
