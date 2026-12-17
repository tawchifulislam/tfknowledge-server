// One-time cleanup. Comments and topic requests used to be HTML-escaped before
// saving, so an apostrophe was stored as &#x27; and showed up that way on the
// site. New data is stored as plain text; this converts the old rows back.
//
//   node scripts/fix-escaped-text.js --dry-run   look only, change nothing
//   node scripts/fix-escaped-text.js             apply the fix
import 'dotenv/config';
import mongoose from 'mongoose';
import validator from 'validator';

const dryRun = process.argv.includes('--dry-run');
const ESCAPED = /&(amp|lt|gt|quot|#x27|#x2F|#x5C|#96);/;

await mongoose.connect(process.env.MONGODB_URI, { dbName: 'tfknowledgedb' });
const db = mongoose.connection.db;

const targets = [
  { collection: 'comments', fields: ['content'] },
  { collection: 'topicrequests', fields: ['title', 'reason'] },
];

for (const { collection, fields } of targets) {
  let changed = 0;
  const cursor = db.collection(collection).find({});

  for await (const doc of cursor) {
    const update = {};
    for (const field of fields) {
      const value = doc[field];
      if (typeof value === 'string' && ESCAPED.test(value)) {
        update[field] = validator.unescape(value);
      }
    }
    if (Object.keys(update).length === 0) continue;

    changed++;
    if (dryRun) {
      console.log(`[dry-run] ${collection} ${doc._id}:`, update);
    } else {
      await db.collection(collection).updateOne({ _id: doc._id }, { $set: update });
    }
  }

  console.log(`${collection}: ${changed} document(s) ${dryRun ? 'would change' : 'fixed'}`);
}

await mongoose.disconnect();
