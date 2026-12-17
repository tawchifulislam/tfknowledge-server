import { readSession } from '../lib/session.js';

export const requireAuth = async (req, res, next) => {
  const session = await readSession(req);

  if (!session) {
    return res.status(401).json({ message: 'Please sign in to continue' });
  }

  req.user = session.user;
  next();
};
