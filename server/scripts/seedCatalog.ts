import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.ts';
import { seedCatalogIfNeeded } from '../utils/seedData.ts';

async function run() {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('Error: Could not connect to MongoDB Atlas.');
    process.exit(1);
  }

  await seedCatalogIfNeeded();
  console.log('Catalog seed complete.');
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('Catalog seed failed:', err);
  process.exit(1);
});
