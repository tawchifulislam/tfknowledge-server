import mongoose from 'mongoose';
import TopicRequest from './TopicRequest.js';

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    // content and excerpt are checked by the API before saving; reader
    // drafts are allowed to be unfinished.
    content: {
      type: String,
      default: '',
    },
    excerpt: {
      type: String,
      default: '',
      maxlength: 200,
    },
    coverImage: {
      type: String,
      default: null,
    },
    tags: {
      type: [String],
      default: [],
    },
    language: {
      type: String,
      enum: ['bn', 'en'],
      default: 'bn',
    },
    status: {
      type: String,
      enum: ['draft', 'pending', 'changes_requested', 'published'],
      default: 'draft',
    },
    // 'article' = written by the owner, 'research' = written by a reader
    kind: {
      type: String,
      enum: ['article', 'research'],
      default: 'article',
    },
    authorName: { type: String, default: '' },
    research: {
      timeframe: { type: String, default: '', maxlength: 80 },
      methodology: { type: String, default: '', maxlength: 1500 },
      sources: [
        {
          _id: false,
          title: { type: String, required: true, maxlength: 200 },
          url: { type: String, default: null },
          kind: { type: String, enum: ['primary', 'secondary'], default: 'secondary' },
        },
      ],
      checklist: {
        original: { type: Boolean, default: false },
        sourced: { type: Boolean, default: false },
        respectful: { type: Boolean, default: false },
      },
    },
    submittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, default: '', maxlength: 1000 },
    requestId: { type: mongoose.Schema.Types.ObjectId, default: null },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    readingMinutes: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true },
);

postSchema.index({ status: 1, publishedAt: -1 });
postSchema.index({ status: 1, tags: 1, publishedAt: -1 });
postSchema.index({ authorId: 1, kind: 1, status: 1 });
postSchema.index({ kind: 1, status: 1, submittedAt: 1 });

// keeps a reserved topic in step with the article written for it
postSchema.post('save', async function (post) {
  if (!post.requestId) return;
  const mine = {
    _id: post.requestId,
    $or: [{ claimedBy: post.authorId }, { claimedUntil: null }, { claimedUntil: { $lt: new Date() } }],
  };
  if (post.status === 'published') {
    await TopicRequest.updateOne(
      { ...mine, status: { $ne: 'written' } },
      {
        status: 'written',
        writtenAt: new Date(),
        articleUrl: `/articles/${post.slug}`,
        writerId: post.authorId,
        claimedBy: null,
        claimedByName: '',
        claimedUntil: null,
      },
    );
  } else if (post.status === 'pending') {
    // nobody else can take the topic while the editor is reading
    const claimedUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await TopicRequest.updateOne({ _id: post.requestId, claimedBy: post.authorId }, { claimedUntil });
  }
});

export default mongoose.model('Post', postSchema);
