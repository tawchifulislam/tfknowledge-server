import mongoose from 'mongoose';

// One row per reader per post. A read only counts once it is "completed".
const readSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
    status: { type: String, enum: ['started', 'completed'], default: 'started' },
  },
  { timestamps: false },
);

readSchema.index({ userId: 1, postId: 1 }, { unique: true });
readSchema.index({ userId: 1, status: 1 });

export default mongoose.model('Read', readSchema);
