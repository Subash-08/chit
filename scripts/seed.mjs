import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq > 0 && !process.env[t.slice(0, eq).trim()]) {
      process.env[t.slice(0, eq).trim()] = t.slice(eq + 1).trim();
    }
  }
}

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chit-fund-erp';
await mongoose.connect(uri);
const existing = await mongoose.connection.db.collection('users').countDocuments();
console.log(`MongoDB connected: ${uri}`);
console.log(`Existing users: ${existing}`);
console.log(`Existing chits: ${await mongoose.connection.db.collection('chits').countDocuments()}`);
console.log(`Existing enrolments: ${await mongoose.connection.db.collection('enrolments').countDocuments()}`);
if (existing > 0 && !process.argv.includes('--reset')) {
  console.log('Database already seeded and ready for Next.js ERP.');
}
await mongoose.disconnect();
