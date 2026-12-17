import { fromNodeHeaders } from 'better-auth/node';
import { getAuth } from './auth.js';

// fresh: true skips the cookie cache and reads the session from the database.
export const readSession = (req, { fresh = false } = {}) =>
  getAuth().api.getSession({
    headers: fromNodeHeaders(req.headers),
    ...(fresh && { query: { disableCookieCache: true } }),
  });
