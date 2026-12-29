// One-time: shows requests that admins added earlier as "Editor".
// Note: this includes anything a current admin requested before becoming admin.
//
//   node scripts/label-editor-requests.js
import 'dotenv/config';
import mongoose from 'mongoose';
import TopicRequest from '../src/models/TopicRequest.js';

await mongoose.connect(process.env.MONGODB_URI, { dbName: 'tfknowledgedb' });

const admins = await mongoose.connection.db.collection('user').find({ role: 'admin' }).project({ _id: 1 }).toArray();
const result = await TopicRequest.updateMany(
  { requestedBy: { $in: admins.map(a => a._id) } },
  { requestedByName: 'Editor' },
);

console.log(`${admins.length} admin account(s), ${result.modifiedCount} request(s) updated.`);
await mongoose.disconnect();
