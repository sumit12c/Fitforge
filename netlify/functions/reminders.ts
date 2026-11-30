import { schedule } from '@netlify/functions';
import { connectDatabase } from '../../server/config/db.ts';
import { runReminderSweep } from '../../server/services/reminderService.ts';

export const handler = schedule('*/15 * * * *', async () => {
  const connected = await connectDatabase();
  if (!connected) {
    throw new Error('Unable to connect to MongoDB Atlas for the reminder sweep.');
  }

  const createdCount = await runReminderSweep();
  console.log(`[FitForge Scheduler] Created ${createdCount} reminder notifications.`);
  return {
    statusCode: 200,
    body: JSON.stringify({ createdCount }),
  };
});
