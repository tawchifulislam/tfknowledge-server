import mongoose from 'mongoose';

// An admin listed here is second level. Admins not listed are main admins.
const adminLimitSchema = new mongoose.Schema(
  { userId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true } },
  { timestamps: true },
);

export default mongoose.model('AdminLimit', adminLimitSchema);
