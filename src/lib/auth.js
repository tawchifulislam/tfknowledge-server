import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import mongoose from 'mongoose';
import { env } from '../config/env.js';

let authInstance = null;

const DAY = 60 * 60 * 24;

// Takes the database so tests can use an in-memory one.
export const createAuth = database =>
  betterAuth({
      database,
      baseURL: env.BETTER_AUTH_URL,
      trustedOrigins: env.CLIENT_ORIGINS,
      session: {
        // A signed-in reader stays signed in for 30 days of inactivity. Every
        // visit older than a day pushes the expiry forward again, so someone
        // who reads regularly is never logged out, and an abandoned session
        // still ends by itself.
        expiresIn: 30 * DAY,
        updateAge: DAY,
        // Short-lived signed cookie cache: most requests skip a database lookup.
        // requireAdmin bypasses it, so role changes always apply instantly there.
        cookieCache: { enabled: true, maxAge: 5 * 60 },
      },
      rateLimit: { enabled: true, window: 60, max: 60 },
      advanced: {
        crossSubDomainCookies: {
          enabled: false,
        },
        defaultCookieAttributes: {
          // Proxied: the cookie belongs to the website itself, so "lax" is
          // enough and is the safer setting. Otherwise the browser sees the
          // server as another site and only "none" (plus secure) lets the
          // cookie through, and only if third-party cookies are allowed.
          sameSite: env.PROXIED ? 'lax' : 'none',
          secure: env.isProduction || env.BETTER_AUTH_URL.startsWith('https://'),
          httpOnly: true,
        },
      },
      socialProviders: {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        },
      },
      user: {
        additionalFields: {
          role: {
            type: 'string',
            defaultValue: 'user',
            // SECURITY: without input:false a signed-in user can send
            // updateUser({ role: 'admin' }) and promote themselves.
            input: false,
          },
        },
      },
    });

export const getAuth = () => {
  if (!authInstance) {
    authInstance = createAuth(mongodbAdapter(mongoose.connection.db));
  }
  return authInstance;
};
