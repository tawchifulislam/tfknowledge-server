import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  CLIENT_URL: z.string().min(1, 'CLIENT_URL is required'),
  BETTER_AUTH_URL: z.string().min(1, 'BETTER_AUTH_URL is required'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

const clean = url => url.trim().replace(/\/+$/, '');

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === 'production',
  // CLIENT_URL may hold several origins separated by commas
  CLIENT_ORIGINS: parsed.data.CLIENT_URL.split(',')
    .map(clean)
    .filter(Boolean),
};

if (!process.env.BETTER_AUTH_SECRET && !process.env.AUTH_SECRET) {
  console.warn(
    'Warning: BETTER_AUTH_SECRET is not set. Set a long random value in production.',
  );
}
