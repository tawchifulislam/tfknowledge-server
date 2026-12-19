import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

// Signed-in users are limited per account, everyone else per IP.
// (needs app.set('trust proxy', 1) behind Render/Vercel, set in server.js)
const keyGenerator = req =>
  req.user?.id ? `u:${req.user.id}` : `ip:${ipKeyGenerator(req.ip)}`;

const limiter = ({ windowMs, limit, message }) =>
  rateLimit({
    windowMs,
    limit,
    keyGenerator,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message },
  });

export const apiLimiter = limiter({
  windowMs: 60 * 1000,
  limit: 300,
  message: 'Too many requests. Please slow down.',
});

export const writeLimiter = limiter({
  windowMs: 5 * 60 * 1000,
  limit: 30,
  message: 'Too many requests. Please slow down.',
});

export const authActionLimiter = limiter({
  windowMs: 60 * 1000,
  limit: 20,
  message: 'Too many requests. Please try again shortly.',
});

export const commentLimiter = limiter({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  message: 'You are commenting too fast. Please wait a few minutes.',
});

export const readLimiter = limiter({
  windowMs: 10 * 60 * 1000,
  limit: 120,
  message: 'Too many requests. Please slow down.',
});
