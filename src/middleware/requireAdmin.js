import { readSession } from '../lib/session.js';

export const requireAdmin = async (req, res, next) => {
  // fresh: admin actions always check the database, never the cookie cache
  const session = await readSession(req, { fresh: true });

  if (!session) {
    return res.status(401).json({ message: 'Please sign in to continue' });
  }

  if (session.user.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden' });
  }

  req.user = session.user;
  next();
};
