import { env } from './config/env.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { toNodeHandler } from 'better-auth/node';
import { connectDB, disconnectDB } from './config/db.js';
import { getAuth } from './lib/auth.js';
import postRoutes from './routes/postRoutes.js';
import reactionRoutes from './routes/reactionRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import topicRequestRoutes from './routes/topicRequestRoutes.js';
import teamRoutes from './routes/teamRoutes.js';
import voteRoutes from './routes/voteRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import researchRoutes from './routes/researchRoutes.js';
import readRoutes from './routes/readRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { sanitizeBody } from './middleware/sanitizeBody.js';
import { apiLimiter } from './middleware/rateLimiter.js';

const startServer = async () => {
  const app = express();
  let ready = false;

  // Render/Vercel sit in front of this server. Without this, every visitor
  // looks like the same IP and shares one rate-limit bucket.
  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.disable('x-powered-by');

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(compression());

  app.use(
    cors({
      origin: (origin, callback) => {
        // no Origin header = server-to-server call (Next.js) or curl
        if (!origin || env.CLIENT_ORIGINS.includes(origin)) {
          return callback(null, true);
        }
        callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      maxAge: 60 * 60 * 24,
    }),
  );

  app.get('/', (req, res) => {
    res.json({ message: 'Thirsty for Knowledge API is running' });
  });

  app.get('/api/health', (req, res) => {
    // "cookies" tells you which sign-in mode is active:
    //   first-party = the website forwards /api to this server (works with
    //                 blocked third-party cookies)
    //   cross-site  = the browser talks to this server directly
    res.json({
      status: 'ok',
      ready,
      cookies: env.PROXIED ? 'first-party' : 'cross-site',
    });
  });

  app.use((req, res, next) => {
    if (ready) return next();
    res.set('Retry-After', '5');
    res
      .status(503)
      .json({ message: 'Server is warming up, please retry shortly' });
  });

  const server = app.listen(env.PORT, () =>
    console.log(`Server running on port ${env.PORT}`),
  );

  await connectDB();

  const auth = getAuth();

  // Better Auth reads the raw request itself, so it goes before express.json
  // and uses its own rate limiter.
  app.all('/api/auth/*splat', toNodeHandler(auth));

  app.use('/api', apiLimiter);
  app.use(express.json({ limit: '1mb' }));
  app.use(sanitizeBody);

  app.use('/api/posts', postRoutes);
  app.use('/api/reactions', reactionRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/topic-requests', topicRequestRoutes);
  app.use('/api/team', teamRoutes);
  app.use('/api/votes', voteRoutes);
  app.use('/api/profiles', profileRoutes);
  app.use('/api/research', researchRoutes);
  app.use('/api/reads', readRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  ready = true;
  console.log('Server ready');

  const shutdown = signal => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

process.on('unhandledRejection', reason => {
  console.error('Unhandled rejection:', reason);
});

startServer();
