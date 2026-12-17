import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import mongoose from 'mongoose';
import { env } from '../config/env.js';

let authInstance = null;

export const getAuth = () => {
  if (!authInstance) {
    authInstance = betterAuth({
      database: mongodbAdapter(mongoose.connection.db),
      baseURL: env.BETTER_AUTH_URL,
      trustedOrigins: env.CLIENT_ORIGINS,
      // Short-lived signed cookie cache: most requests skip a database lookup.
      // requireAdmin bypasses it, so role changes always apply instantly there.
      session: {
        cookieCache: { enabled: true, maxAge: 5 * 60 },
      },
      rateLimit: { enabled: true, window: 60, max: 60 },
      advanced: {
        crossSubDomainCookies: {
          enabled: false,
        },
        defaultCookieAttributes: {
          sameSite: 'none',
          secure: true,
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
  }
  return authInstance;
};
