import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  status: { type: String, enum: ['active', 'disabled'], default: 'active' },
  alertPreferences: {
    newJobs: { type: Boolean, default: false },
    deadlines: { type: Boolean, default: false },
    states: [{ type: String, enum: ['TS', 'AP'] }]
  }
}, { timestamps: true });

userSchema.index(
  { role: 1 },
  {
    unique: true,
    partialFilterExpression: { role: 'admin' },
    name: 'unique_admin_role'
  }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
