import TopicRequest from '../models/TopicRequest.js';
import { topicStatusSchema } from '../lib/schemas.js';

export const canEditLink = (topic, user) =>
  !!user && (user.role === 'admin' || [topic.writerId, topic.claimedBy].some(id => id && String(id) === user.id));

export const saveTopicLink = async (req, res) => {
  const fail = (status, message) => res.status(status).json({ message });
  const parsed = topicStatusSchema.shape.articleUrl.safeParse(req.body?.articleUrl);
  if (!parsed.success || parsed.data === undefined) return fail(400, 'Use a full https link.');
  const articleUrl = parsed.data;

  const topic = await TopicRequest.findById(req.params.id).select('+writerId +claimedBy status').lean();
  if (!topic || topic.status !== 'written') return fail(404, 'This request is not published yet.');
  if (!canEditLink(topic, req.user)) return fail(403, 'Only an editor or the writer can change this link.');
  // writers can point to articles on this site only
  if (req.user.role !== 'admin' && articleUrl && !articleUrl.startsWith('/articles/')) {
    return fail(400, 'Paste the link of your article on this site.');
  }

  await TopicRequest.updateOne({ _id: req.params.id }, { articleUrl });
  res.json({ articleUrl });
};
