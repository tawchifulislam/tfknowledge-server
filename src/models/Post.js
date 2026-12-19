import mongoose from 'mongoose';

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

export default mongoose.model('Post', postSchema);
