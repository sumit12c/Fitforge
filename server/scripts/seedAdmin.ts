import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.ts';
import { connectDatabase } from '../config/db.ts';
import { User } from '../models/User.ts';
import { AdminLog } from '../models/AdminLog.ts';

async function run() {
  if (!env.mongoUri) {
    console.error('Error: MONGODB_URI is not set in .env');
    process.exit(1);
  }
  if (!env.adminEmail || !env.adminPassword) {
    console.error('Error: ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
    process.exit(1);
  }
  if (env.adminPassword.length < 8) {
    console.error('Error: ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  const connected = await connectDatabase();
  if (!connected) {
    console.error('Error: Failed to connect to MongoDB Atlas.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(env.adminPassword, 12);
  let admin = await User.findOne({ email: env.adminEmail });

  if (!admin) {
    admin = await User.create({
      fullName: env.adminName || 'FitForge Admin',
      email: env.adminEmail,
      passwordHash,
      dateOfBirth: new Date('1990-01-01'),
      role: 'admin',
      status: 'active',
      termsAccepted: true,
      onboardingCompleted: true,
    });
    console.log(`Created new admin account: ${admin.email}`);
  } else {
    admin.role = 'admin';
    admin.status = 'active';
    admin.passwordHash = passwordHash;
    await admin.save();
    console.log(`Updated existing admin account: ${admin.email}`);
  }

  await AdminLog.create({
    adminId: admin._id,
    adminEmail: admin.email,
    action: 'ADMIN_SEED_SCRIPT',
    targetType: 'system',
    targetId: admin._id.toString(),
    details: 'Initial administrator seeded via secure CLI script.',
  });

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('Seed admin failed:', err);
  process.exit(1);
});
