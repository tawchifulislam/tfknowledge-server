import Profile from '../models/Profile.js';
import Post from '../models/Post.js';
import Read from '../models/Read.js';
import { computeBadges } from '../lib/badges.js';

const FIELDS = [
  'fullName',
  'photo',
  'bio',
  'affiliation',
  'interests',
  'currentlyResearching',
];

const isFilled = (profile, key) =>
  key === 'interests' ? profile.interests?.length > 0 : Boolean(profile[key]);

// How complete the profile is, and which fields are still empty
export const completionOf = profile => {
  const p = profile || {};
  const missing = FIELDS.filter(key => !isFilled(p, key));
  return {
    percent: Math.round(((FIELDS.length - missing.length) / FIELDS.length) * 100),
    missing,
  };
};

export const statsFor = async userId => {
  const [reads, research] = await Promise.all([
    Read.countDocuments({ userId, status: 'completed' }),
    Post.countDocuments({ authorId: userId, kind: 'research', status: 'published' }),
  ]);
  return { reads, research };
};

const payloadFor = async (user, profile) => {
  const stats = await statsFor(user.id);
  return {
    profile: profile || null,
    // shown as the starting values the first time someone opens the form
    defaults: { fullName: user.name || '', photo: user.image || null },
    completion: completionOf(profile),
    canSubmitResearch: Boolean(profile?.fullName && profile?.bio),
    stats,
    badges: computeBadges(stats),
  };
};

export const getMyProfile = async (req, res) => {
  const profile = await Profile.findOne({ userId: req.user.id }).lean();
  res.json(await payloadFor(req.user, profile));
};

export const saveMyProfile = async (req, res) => {
  const profile = await Profile.findOneAndUpdate(
    { userId: req.user.id },
    { $set: req.body },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean();

  // the name shown on published research follows the profile
  if (profile.fullName) {
    await Post.updateMany(
      { authorId: req.user.id, kind: 'research' },
      { $set: { authorName: profile.fullName } },
    );
  }

  res.json(await payloadFor(req.user, profile));
};

// Public page of a reader. Email and other account details are never sent.
export const getPublicProfile = async (req, res) => {
  const { userId } = req.params;

  const profile = await Profile.findOne({ userId })
    .select('fullName photo bio affiliation interests currentlyResearching')
    .lean();

  if (!profile || !profile.fullName) {
    return res.status(404).json({ message: 'Reader not found' });
  }

  const [articles, stats] = await Promise.all([
    Post.find({ authorId: userId, kind: 'research', status: 'published' })
      .sort({ publishedAt: -1 })
      .limit(50)
      .select(
        'title slug excerpt coverImage tags language publishedAt readingMinutes kind authorName authorId',
      )
      .lean(),
    statsFor(userId),
  ]);

  res.json({
    profile: { ...profile, userId },
    badges: computeBadges(stats).earned,
    stats: { research: stats.research },
    articles,
  });
};
