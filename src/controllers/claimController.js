import Post from '../models/Post.js';
import Profile from '../models/Profile.js';
import TopicRequest from '../models/TopicRequest.js';
import { RULES } from '../lib/researchRules.js';
import { generateUniqueSlug } from '../lib/generateSlug.js';

const CLAIM_DAYS = 7;
const MAX_CLAIMS = 2; // so one person cannot reserve the whole list
const UNFINISHED = ['draft', 'changes_requested', 'pending'];
const fail = (res, status, message) => res.status(status).json({ message });

export const claimTopic = async (req, res) => {
  if (req.user.role === 'admin') return fail(res, 403, 'Admins publish from the editor.');
  const now = new Date();
  const userId = req.user.id;

  const others = await TopicRequest.countDocuments({
    _id: { $ne: req.params.id },
    claimedBy: userId,
    claimedUntil: { $gt: now },
  });
  if (others >= MAX_CLAIMS) {
    return fail(res, 429, `You can hold ${MAX_CLAIMS} topics at a time. Release one first.`);
  }

  // a reservation opens a draft, so the draft limit applies here too
  const existing = await Post.findOne({ authorId: userId, requestId: req.params.id, status: { $in: UNFINISHED } });
  if (!existing) {
    const open = await Post.countDocuments({ authorId: userId, kind: 'research', status: { $in: UNFINISHED } });
    if (open >= RULES.maxOpenPerReader) {
      return fail(res, 429, 'You have too many unfinished articles. Finish or delete one first.');
    }
  }

  // one update, so two people can never both get the same topic
  const topic = await TopicRequest.findOneAndUpdate(
    {
      _id: req.params.id,
      status: { $ne: 'written' },
      // your own topic can be reopened; a new one must still be open
      $and: [
        { $or: [{ claimedBy: userId }, { claimedUntil: null }, { claimedUntil: { $lte: now } }] },
        { $or: [{ status: 'pending' }, { claimedBy: userId }] },
      ],
    },
    { claimedBy: userId },
    { new: true },
  );
  if (!topic) return fail(res, 409, 'This topic is already being written.');

  const profile = await Profile.findOne({ userId }).select('fullName').lean();
  const name = profile?.fullName || req.user.name || '';
  // opening your own topic again does not restart the seven days
  const until = topic.claimedUntil > now ? topic.claimedUntil : new Date(now.getTime() + CLAIM_DAYS * 86400000);
  await TopicRequest.updateOne({ _id: topic._id, claimedBy: userId }, { claimedUntil: until, claimedByName: name });

  let draft = await Post.findOne({ authorId: userId, requestId: topic._id, status: { $in: UNFINISHED } });
  if (!draft) {
    draft = await Post.create({
      slug: await generateUniqueSlug(topic.title),
      title: topic.title.slice(0, 200),
      kind: 'research',
      status: 'draft',
      authorId: userId,
      authorName: name,
      requestId: topic._id,
    });
  }
  res.json({ draftId: draft._id, claim: { name, until, mine: true } });
};

export const releaseTopic = async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') filter.claimedBy = req.user.id;
  const topic = await TopicRequest.findOneAndUpdate(filter, { claimedBy: null, claimedByName: '', claimedUntil: null });
  if (!topic) return fail(res, 404, 'You are not holding this topic.');
  res.json({ claim: null });
};
