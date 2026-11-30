import cron, { type ScheduledTask } from 'node-cron';
import { runReminderSweep } from '../services/reminderService.ts';

let schedulerTask: ScheduledTask | null = null;

export function startReminderScheduler(): void {
  if (schedulerTask) return;
  schedulerTask = cron.schedule('*/15 * * * *', () => {
    runReminderSweep().catch((err) => {
      console.error('[FitForge Scheduler] Error during check-in sweep:', err);
    });
  });
}
