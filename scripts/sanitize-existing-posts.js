// One-time cleanup for posts written before the server cleaned post HTML.
// Removes anything the editor cannot produce (scripts, event handlers,
// iframes) and stores a reading-time for each post.
//
//   node scripts/sanitize-existing-posts.js --dry-run   look only
//   node scripts/sanitize-existing-posts.js             apply
import 'dotenv/config';
import mongoose from 'mongoose';
import Post from '../src/models/Post.js';
import { sanitizePostHtml, calcReadingMinutes } from '../src/lib/sanitizeHtml.js';

const dryRun = process.argv.includes('--dry-run');

await mongoose.connect(process.env.MONGODB_URI, { dbName: 'tfknowledgedb' });

const posts = await Post.find({});
let changed = 0;

for (const post of posts) {
  const clean = sanitizePostHtml(post.content);
  const minutes = calcReadingMinutes(clean);
  const contentChanged = clean !== post.content;
  const minutesChanged = post.readingMinutes !== minutes;

  if (!contentChanged && !minutesChanged) continue;
  changed++;

  console.log(
    `${dryRun ? '[dry-run] ' : ''}${post.slug}: ` +
      `${contentChanged ? 'content cleaned' : 'content unchanged'}, ${minutes} min read`,
  );

  if (!dryRun) {
    await Post.updateOne(
      { _id: post._id },
      { $set: { content: clean, readingMinutes: minutes } },
    );
  }
}

console.log(`${changed} of ${posts.length} post(s) ${dryRun ? 'would change' : 'updated'}`);
await mongoose.disconnect();
