import Comment from '../models/Comment.js';
import Post from '../models/Post.js';
import Profile from '../models/Profile.js';

export const createComment = async (req, res) => {
  const { postId, content, parentCommentId } = req.body;

  const post = await Post.exists({ _id: postId, status: 'published' });
  if (!post) {
    return res.status(404).json({ message: 'Article not found' });
  }

  // Replies are one level deep. A reply to a reply attaches to the top comment.
  let parentId = null;
  if (parentCommentId) {
    const parent = await Comment.findOne({ _id: parentCommentId, postId })
      .select('parentCommentId isDeleted')
      .lean();

    if (!parent) {
      return res.status(404).json({ message: 'Comment to reply to not found' });
    }
    if (parent.isDeleted) {
      return res
        .status(400)
        .json({ message: 'You cannot reply to a deleted comment' });
    }
    parentId = parent.parentCommentId || parent._id;
  }

  const comment = await Comment.create({
    postId,
    content,
    parentCommentId: parentId,
    authorId: req.user.id,
    authorName: req.user.name,
    authorImage: req.user.image || null,
  });

  res.status(201).json(comment);
};

export const getPostComments = async (req, res) => {
  const comments = await Comment.find({ postId: req.params.postId })
    .sort({ createdAt: 1 })
    .limit(500)
    .select('-__v')
    .lean();

  // If the commenter has filled in a profile, that name and photo are shown.
  // Otherwise the name and photo from when they commented are used.
  const ids = [...new Set(comments.map(c => String(c.authorId)))];
  const profiles = ids.length
    ? await Profile.find({ userId: { $in: ids } })
        .select('userId fullName photo')
        .lean()
    : [];
  const byUser = Object.fromEntries(profiles.map(p => [String(p.userId), p]));

  // deleted comments never leave the server with their text
  res.json(
    comments.map(c => {
      const profile = byUser[String(c.authorId)];
      const base = c.isDeleted ? { ...c, content: '', authorImage: null } : c;
      return {
        ...base,
        author: {
          id: String(c.authorId),
          name: profile?.fullName || c.authorName,
          photo: c.isDeleted ? null : profile?.photo || c.authorImage || null,
        },
      };
    }),
  );
};

export const deleteComment = async (req, res) => {
  const comment = await Comment.findById(req.params.id);

  if (!comment) {
    return res.status(404).json({ message: 'Comment not found' });
  }

  const isOwner = comment.authorId.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  comment.isDeleted = true;
  await comment.save();

  res.json({ message: 'Comment deleted' });
};

export const updateComment = async (req, res) => {
  const comment = await Comment.findById(req.params.id);

  if (!comment) {
    return res.status(404).json({ message: 'Comment not found' });
  }

  if (comment.authorId.toString() !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  if (comment.isDeleted) {
    return res.status(400).json({ message: 'Cannot edit a deleted comment' });
  }

  comment.content = req.body.content;
  comment.isEdited = true;
  await comment.save();

  res.json(comment);
};
