import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
    },
    fullName: { type: String, trim: true, default: '', maxlength: 80 },
    photo: { type: String, default: null },
    bio: { type: String, trim: true, default: '', maxlength: 300 },
    affiliation: { type: String, trim: true, default: '', maxlength: 120 },
    major: { type: String, trim: true, default: '', maxlength: 80 },
    interests: { type: [String], default: [] },
    currentlyResearching: { type: String, trim: true, default: '', maxlength: 200 },
  },
  { timestamps: true },
);

export default mongoose.model('Profile', profileSchema);
