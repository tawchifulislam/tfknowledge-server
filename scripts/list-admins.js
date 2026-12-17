// Read-only security check: lists every account that has the admin role.
// Run it once after deploying the role fix and make sure you recognise each one.
//
//   node scripts/list-admins.js
import 'dotenv/config';
import mongoose from 'mongoose';

await mongoose.connect(process.env.MONGODB_URI, { dbName: 'tfknowledgedb' });

const admins = await mongoose.connection.db
  .collection('user')
  .find({ role: 'admin' })
  .project({ name: 1, email: 1, createdAt: 1 })
  .toArray();

console.log(`${admins.length} admin account(s):`);
for (const a of admins) {
  console.log(`- ${a.name} <${a.email}> (created ${a.createdAt?.toISOString?.() ?? 'unknown'})`);
}

await mongoose.disconnect();
