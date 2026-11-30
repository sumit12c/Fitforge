import { getDatabaseStatus } from '../config/db.ts';
import { User, type IUser } from '../models/User.ts';
import { BodyMetric } from '../models/BodyMetric.ts';
import { Notification } from '../models/Notification.ts';
import { getLocalDateKey } from '../utils/fitnessMath.ts';

function getLocalHourMinute(date: Date, timeZone: string): { hour: number; minute: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    return { hour, minute };
  } catch {
    return { hour: date.getUTCHours(), minute: date.getUTCMinutes() };
  }
}

export async function evaluateUserDailyCheckIn(user: IUser, forceIfEnabled = false): Promise<boolean> {
  if (!user.reminders?.dailyWeightCheckIn) return false;

  const tz = user.reminders.timezone || 'UTC';
  const now = new Date();
  const todayKey = getLocalDateKey(now, tz);

  const [targetHourStr, targetMinStr] = (user.reminders.reminderTime || '08:00').split(':');
  const targetHour = Number(targetHourStr) || 8;
  const targetMin = Number(targetMinStr) || 0;
  const localTime = getLocalHourMinute(now, tz);
  const currentTotalMin = localTime.hour * 60 + localTime.minute;
  const targetTotalMin = targetHour * 60 + targetMin;

  if (!forceIfEnabled && currentTotalMin < targetTotalMin) {
    return false;
  }

  const latestMetric = await BodyMetric.findOne({ userId: user._id }).sort({ date: -1 }).lean();
  if (latestMetric) {
    if (latestMetric.dateKey === todayKey) {
      return false;
    }
    const daysSinceLast = Math.floor(
      (now.getTime() - new Date(latestMetric.date).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (user.reminders.frequency === 'every_3_days' && daysSinceLast < 3) return false;
    if (user.reminders.frequency === 'weekly' && daysSinceLast < 7) return false;
  }

  const existingNotification = await Notification.findOne({
    userId: user._id,
    type: 'weight_checkin',
    dateKey: todayKey,
  }).lean();

  if (existingNotification) return false;

  try {
    await Notification.create({
      userId: user._id,
      type: 'weight_checkin',
      dateKey: todayKey,
      title: 'Daily Weight Check-In',
      message: `No body weight entry recorded yet for ${todayKey}. Log today's weight to keep your weekly trend accurate.`,
      read: false,
      actionUrl: '/body-metrics',
    });
    return true;
  } catch {
    return false;
  }
}

export async function runReminderSweep(): Promise<number> {
  const status = getDatabaseStatus();
  if (!status.connected) return 0;

  let createdCount = 0;
  const users = await User.find({
    status: 'active',
    onboardingCompleted: true,
    'reminders.dailyWeightCheckIn': true,
  });

  for (const user of users) {
    const created = await evaluateUserDailyCheckIn(user, false);
    if (created) createdCount++;
  }
  return createdCount;
}
