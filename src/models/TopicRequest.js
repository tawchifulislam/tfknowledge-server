import mongoose from 'mongoose';

const topicRequestSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    requestedByName: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'in-progress', 'written'],
      default: 'pending',
    },
    // who has reserved the topic; the id never leaves the server
    claimedBy: { type: mongoose.Schema.Types.ObjectId, default: null, select: false },
    claimedByName: { type: String, default: '' },
    claimedUntil: { type: Date, default: null },
    writtenAt: { type: Date, default: null },
    writerId: { type: mongoose.Schema.Types.ObjectId, default: null, select: false },
    articleUrl: { type: String, default: '', maxlength: 500 },
    voteScore: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

topicRequestSchema.index({ voteScore: -1, createdAt: -1 });
topicRequestSchema.index({ requestedBy: 1, createdAt: -1 });

export default mongoose.model('TopicRequest', topicRequestSchema);
