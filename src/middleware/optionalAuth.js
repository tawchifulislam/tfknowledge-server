import { readSession } from '../lib/session.js';

// Public routes that can show extra info to signed-in users.
// A failing session lookup must never break a public page.
export const optionalAuth = async (req, res, next) => {
  try {
    const session = await readSession(req);
    if (session) req.user = session.user;
  } catch {
    // treat as anonymous
  }
  next();
};
