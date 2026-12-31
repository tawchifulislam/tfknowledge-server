import mongoose from 'mongoose';
import AdminLimit from '../models/AdminLimit.js';
import { isLimited } from '../middleware/adminLevel.js';

const users = () => mongoose.connection.db.collection('user');
const fail = (res, status, message) => res.status(status).json({ message });

export const myLevel = async (req, res) => res.json({ level: (await isLimited(req.user)) ? 2 : 1 });

export const listTeam = async (req, res) => {
  const [admins, limits] = await Promise.all([
    users().find({ role: 'admin' }).project({ name: 1, email: 1 }).toArray(),
    AdminLimit.find().select('userId').lean(),
  ]);
  const second = new Set(limits.map(l => String(l.userId)));
  res.json(admins.map(a => ({ id: String(a._id), name: a.name, email: a.email, level: second.has(String(a._id)) ? 2 : 1 })));
};

export const addSecondAdmin = async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email) return fail(res, 400, 'Enter an email address.');
  const user = await users().findOne({ email });
  if (!user) return fail(res, 404, 'This person has to sign in to the site once first.');
  if (user.role === 'admin') return fail(res, 409, 'This person is already an admin.');
  // the limit is written first, so there is no moment with full rights
  await AdminLimit.updateOne({ userId: user._id }, { userId: user._id }, { upsert: true });
  await users().updateOne({ _id: user._id }, { $set: { role: 'admin' } });
  res.status(201).json({ id: String(user._id), name: user.name, email: user.email, level: 2 });
};

export const removeSecondAdmin = async (req, res) => {
  const limit = await AdminLimit.findOne({ userId: req.params.id });
  if (!limit) return fail(res, 404, 'Not a second-level admin.');
  await users().updateOne({ _id: limit.userId }, { $set: { role: 'user' } });
  await limit.deleteOne();
  res.json({ ok: true });
};
