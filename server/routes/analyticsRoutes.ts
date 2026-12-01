import { Router, type Response } from 'express';
import { BodyMetric } from '../models/BodyMetric.ts';
import { Meal } from '../models/Meal.ts';
import { WorkoutSession } from '../models/WorkoutSession.ts';
import { RecoveryLog } from '../models/RecoveryLog.ts';
import { PersonalRecord } from '../models/PersonalRecord.ts';
import { Notification } from '../models/Notification.ts';
import { Goal } from '../models/Goal.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { evaluateUserDailyCheckIn } from '../services/reminderService.ts';
import { getLocalDateKey } from '../utils/fitnessMath.ts';

const router = Router();

// GET /api/analytics/dashboard — Strictly real user MongoDB records for main dashboard
router.get('/dashboard', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const tz = user.reminders?.timezone || 'UTC';
    const todayKey = getLocalDateKey(new Date(), tz);

    // Evaluate reminders alongside the dashboard reads to avoid serial database round trips.
    const reminderEvaluation = evaluateUserDailyCheckIn(user, false);
    const pendingNotificationsQuery = Notification.find({ userId: user._id, read: false })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const sevenDaysAgoKey = getLocalDateKey(sevenDaysAgo, tz);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      latestMetric,
      weightHistory,
      todayMeals,
      todayRecovery,
      todaySessions,
      weeklySessions,
      upcomingSessions,
      recentPRs,
      activeGoals,
      allCompletedDates,
      reminderCreated,
      initialPendingNotifications,
    ] = await Promise.all([
      BodyMetric.findOne({ userId: user._id }).sort({ date: -1 }).lean(),
      BodyMetric.find({ userId: user._id, date: { $gte: thirtyDaysAgo } }).sort({ date: 1 }).lean(),
      Meal.find({ userId: user._id, dateKey: todayKey }).lean(),
      RecoveryLog.findOne({ userId: user._id, dateKey: todayKey }).lean(),
      WorkoutSession.find({ userId: user._id, dateKey: todayKey }).lean(),
      WorkoutSession.find({ userId: user._id, dateKey: { $gte: sevenDaysAgoKey } }).lean(),
      WorkoutSession.find({
        userId: user._id,
        dateKey: { $gte: todayKey },
        status: { $in: ['scheduled', 'in_progress', 'paused'] },
      })
        .sort({ dateKey: 1 })
        .limit(5)
        .lean(),
      PersonalRecord.find({ userId: user._id }).sort({ achievedAt: -1 }).limit(5).lean(),
      Goal.find({ userId: user._id, status: 'active' }).limit(4).lean(),
      WorkoutSession.find({ userId: user._id, status: 'completed' }).select('dateKey').sort({ dateKey: -1 }).lean(),
      reminderEvaluation,
      pendingNotificationsQuery,
    ]);

    const pendingNotifications = reminderCreated
      ? await Notification.find({ userId: user._id, read: false })
          .sort({ createdAt: -1 })
          .limit(5)
          .lean()
      : initialPendingNotifications;

    const nutritionToday = todayMeals.reduce(
      (acc, m) => {
        acc.calories += m.totals?.calories || 0;
        acc.protein += m.totals?.protein || 0;
        acc.carbohydrates += m.totals?.carbohydrates || 0;
        acc.fat += m.totals?.fat || 0;
        acc.waterMl += m.waterMl || 0;
        return acc;
      },
      { calories: 0, protein: 0, carbohydrates: 0, fat: 0, waterMl: 0 }
    );

    const targets = user.onboarding?.targets || {
      calorieTarget: 2200,
      proteinGrams: 120,
      carbsGrams: 250,
      fatGrams: 65,
      waterTargetMl: 2500,
    };

    // Weekly workout activity series (last 7 local calendar days)
    const weeklyActivity = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dk = getLocalDateKey(d, tz);
      const daySessions = weeklySessions.filter((s) => s.dateKey === dk && s.status === 'completed');
      weeklyActivity.push({
        dateKey: dk,
        label: dk.slice(5),
        workouts: daySessions.length,
        minutes: daySessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0),
      });
    }

    // Streak calculation
    const uniqueCompletedDates = Array.from(new Set(allCompletedDates.map((s) => s.dateKey))).sort().reverse();
    let workoutStreak = 0;
    if (uniqueCompletedDates.length > 0) {
      const todayMs = new Date(`${todayKey}T00:00:00Z`).getTime();
      const latestMs = new Date(`${uniqueCompletedDates[0]}T00:00:00Z`).getTime();
      if (Math.round((todayMs - latestMs) / 86400000) <= 2) {
        workoutStreak = 1;
        for (let i = 1; i < uniqueCompletedDates.length; i++) {
          const d1 = new Date(`${uniqueCompletedDates[i - 1]}T00:00:00Z`).getTime();
          const d2 = new Date(`${uniqueCompletedDates[i]}T00:00:00Z`).getTime();
          if (Math.round((d1 - d2) / 86400000) <= 2) workoutStreak++;
          else break;
        }
      }
    }

    // Daily goal completion checklist (real data checks)
    const dailyChecks = [
      {
        label: 'Workout session logged',
        done: todaySessions.some((s) => s.status === 'completed' || s.status === 'rest'),
      },
      {
        label: 'Nutrition logged today',
        done: todayMeals.some((m) => m.items.length > 0),
      },
      {
        label: 'Recovery check-in completed',
        done: Boolean(todayRecovery),
      },
      {
        label: 'Weight logged today',
        done: latestMetric?.dateKey === todayKey,
      },
    ];
    const completionPct = Math.round(
      (dailyChecks.filter((c) => c.done).length / dailyChecks.length) * 100
    );

    return res.json({
      success: true,
      todayKey,
      overview: {
        currentWeightKg: latestMetric?.weightKg ?? user.onboarding?.personal?.currentWeightKg ?? null,
        targetWeightKg: user.onboarding?.fitnessGoals?.targetWeightKg ?? null,
        caloriesConsumed: Math.round(nutritionToday.calories),
        calorieTarget: targets.calorieTarget,
        caloriesRemaining: Math.max(0, targets.calorieTarget - Math.round(nutritionToday.calories)),
        proteinConsumed: Number(nutritionToday.protein.toFixed(1)),
        proteinTarget: targets.proteinGrams,
        carbsConsumed: Number(nutritionToday.carbohydrates.toFixed(1)),
        carbsTarget: targets.carbsGrams,
        fatConsumed: Number(nutritionToday.fat.toFixed(1)),
        fatTarget: targets.fatGrams,
        waterMl: Math.round(nutritionToday.waterMl),
        waterTargetMl: targets.waterTargetMl,
        todaysWorkout: todaySessions[0] || null,
        sleepDurationHours: todayRecovery?.sleepDurationHours ?? null,
        recoveryStatus: todayRecovery?.guidanceLevel ?? null,
        recoverySummary: todayRecovery?.guidanceSummary ?? null,
        workoutStreak,
        dailyChecks,
        completionPct,
      },
      charts: {
        weeklyActivity,
        weightProgression: weightHistory.map((m) => ({
          dateKey: m.dateKey,
          weightKg: m.weightKg,
          bmi: m.bmi,
        })),
      },
      widgets: {
        recentPRs,
        upcomingSessions,
        pendingNotifications,
        activeGoals,
      },
    });
  } catch (err) {
    console.error('[Dashboard Analytics Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard data.' });
  }
});

// GET /api/analytics/overview?range=7d|30d|90d|custom&start=YYYY-MM-DD&end=YYYY-MM-DD
router.get('/overview', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const tz = user.reminders?.timezone || 'UTC';
    const range = String(req.query.range || '30d');
    const now = new Date();
    let endKey = getLocalDateKey(now, tz);
    let startDate = new Date(now);

    if (range === '7d') startDate.setDate(now.getDate() - 6);
    else if (range === '90d') startDate.setDate(now.getDate() - 89);
    else if (range === 'custom' && typeof req.query.start === 'string' && typeof req.query.end === 'string') {
      startDate = new Date(`${req.query.start}T00:00:00.000Z`);
      endKey = req.query.end;
    } else {
      startDate.setDate(now.getDate() - 29);
    }

    const startKey = getLocalDateKey(startDate, tz);

    const [metrics, sessions, meals, recoveryLogs, prs] = await Promise.all([
      BodyMetric.find({ userId: user._id, dateKey: { $gte: startKey, $lte: endKey } }).sort({ dateKey: 1 }).lean(),
      WorkoutSession.find({ userId: user._id, dateKey: { $gte: startKey, $lte: endKey } }).sort({ dateKey: 1 }).lean(),
      Meal.find({ userId: user._id, dateKey: { $gte: startKey, $lte: endKey } }).sort({ dateKey: 1 }).lean(),
      RecoveryLog.find({ userId: user._id, dateKey: { $gte: startKey, $lte: endKey } }).sort({ dateKey: 1 }).lean(),
      PersonalRecord.find({ userId: user._id }).sort({ achievedAt: -1 }).lean(),
    ]);

    // Aggregate daily nutrition
    const nutritionMap = new Map<string, { dateKey: string; calories: number; protein: number; carbs: number; fat: number }>();
    for (const meal of meals) {
      const existing = nutritionMap.get(meal.dateKey) || {
        dateKey: meal.dateKey,
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
      };
      existing.calories += meal.totals?.calories || 0;
      existing.protein += meal.totals?.protein || 0;
      existing.carbs += meal.totals?.carbohydrates || 0;
      existing.fat += meal.totals?.fat || 0;
      nutritionMap.set(meal.dateKey, existing);
    }
    const nutritionSeries = Array.from(nutritionMap.values()).map((n) => ({
      dateKey: n.dateKey,
      calories: Math.round(n.calories),
      protein: Number(n.protein.toFixed(1)),
      carbs: Number(n.carbs.toFixed(1)),
      fat: Number(n.fat.toFixed(1)),
    }));

    // Workout exercise frequency & volume
    const completedSessions = sessions.filter((s) => s.status === 'completed');
    const muscleFreqMap = new Map<string, number>();
    let totalWorkoutDuration = 0;
    for (const s of completedSessions) {
      totalWorkoutDuration += s.durationMinutes || 0;
      for (const ex of s.exercises) {
        if (ex.skipped) continue;
        muscleFreqMap.set(ex.muscleGroup, (muscleFreqMap.get(ex.muscleGroup) || 0) + 1);
      }
    }
    const muscleFrequency = Array.from(muscleFreqMap.entries()).map(([muscleGroup, count]) => ({
      muscleGroup,
      count,
    }));

    // Weekly workout frequency
    const weekMap = new Map<string, { week: string; completed: number; durationMin: number }>();
    for (const s of completedSessions) {
      const d = new Date(`${s.dateKey}T00:00:00Z`);
      const day = d.getUTCDay();
      const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d.setUTCDate(diff)).toISOString().slice(0, 10);
      const entry = weekMap.get(monday) || { week: monday, completed: 0, durationMin: 0 };
      entry.completed++;
      entry.durationMin += s.durationMinutes || 0;
      weekMap.set(monday, entry);
    }

    const avgCalories = nutritionSeries.length
      ? Math.round(nutritionSeries.reduce((s, n) => s + n.calories, 0) / nutritionSeries.length)
      : 0;
    const avgProtein = nutritionSeries.length
      ? Number((nutritionSeries.reduce((s, n) => s + n.protein, 0) / nutritionSeries.length).toFixed(1))
      : 0;
    const avgSleep = recoveryLogs.length
      ? Number((recoveryLogs.reduce((s, r) => s + r.sleepDurationHours, 0) / recoveryLogs.length).toFixed(1))
      : 0;

    return res.json({
      success: true,
      range: { startKey, endKey, label: range },
      weightSeries: metrics.map((m) => ({ dateKey: m.dateKey, weightKg: m.weightKg, bmi: m.bmi })),
      workoutSummary: {
        totalCompleted: completedSessions.length,
        totalScheduled: sessions.length,
        totalDurationMin: totalWorkoutDuration,
        weeklyFrequency: Array.from(weekMap.values()),
        muscleFrequency,
        sessionTimeline: completedSessions.map((s: any) => ({
          dateKey: s.dateKey,
          planName: s.planName,
          durationMinutes: s.durationMinutes,
          totalSets: (s.exercises || []).reduce(
            (acc: number, ex: any) => acc + (ex.sets || []).filter((st: any) => st.completed).length,
            0
          ),
          totalVolume: (s.exercises || []).reduce(
            (acc: number, ex: any) =>
              acc +
              (ex.sets || [])
                .filter((st: any) => st.completed)
                .reduce((v: number, st: any) => v + (st.actualWeightKg || 0) * (st.actualReps || 0), 0),
            0
          ),
        })),
      },
      nutritionSummary: {
        avgCalories,
        avgProtein,
        dailySeries: nutritionSeries,
        targets: user.onboarding?.targets,
      },
      recoverySummary: {
        avgSleep,
        logs: recoveryLogs.map((r) => ({
          dateKey: r.dateKey,
          sleepDurationHours: r.sleepDurationHours,
          sleepQuality: r.sleepQuality,
          muscleSoreness: r.muscleSoreness,
          fatigue: r.fatigue,
        })),
      },
      personalRecords: prs,
    });
  } catch (err) {
    console.error('[Analytics Overview Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to load analytics.' });
  }
});

// GET /api/analytics/report?range=weekly|monthly|custom&start=...&end=...
router.get('/report', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const tz = user.reminders?.timezone || 'UTC';
    const range = String(req.query.range || 'weekly');
    const now = new Date();
    let endKey = getLocalDateKey(now, tz);
    const startDate = new Date(now);

    if (range === 'monthly') startDate.setDate(now.getDate() - 29);
    else if (range === 'custom' && typeof req.query.start === 'string' && typeof req.query.end === 'string') {
      const parsedStart = new Date(`${req.query.start}T00:00:00.000Z`);
      if (!Number.isNaN(parsedStart.getTime())) startDate.setTime(parsedStart.getTime());
      endKey = req.query.end;
    } else {
      startDate.setDate(now.getDate() - 6);
    }

    const startKey = getLocalDateKey(startDate, tz);

    const [metrics, sessions, meals, recoveryLogs, prs, goals] = await Promise.all([
      BodyMetric.find({ userId: user._id, dateKey: { $gte: startKey, $lte: endKey } }).sort({ dateKey: 1 }).lean(),
      WorkoutSession.find({ userId: user._id, dateKey: { $gte: startKey, $lte: endKey } }).sort({ dateKey: 1 }).lean(),
      Meal.find({ userId: user._id, dateKey: { $gte: startKey, $lte: endKey } }).lean(),
      RecoveryLog.find({ userId: user._id, dateKey: { $gte: startKey, $lte: endKey } }).lean(),
      PersonalRecord.find({ userId: user._id }).sort({ achievedAt: -1 }).lean(),
      Goal.find({ userId: user._id }).lean(),
    ]);

    const completedSessions = sessions.filter((s) => s.status === 'completed');
    const startWeight = metrics[0]?.weightKg ?? null;
    const endWeight = metrics[metrics.length - 1]?.weightKg ?? null;
    const weightChange =
      startWeight !== null && endWeight !== null ? Number((endWeight - startWeight).toFixed(2)) : null;

    const nutritionByDay = new Map<string, { calories: number; protein: number; carbs: number; fat: number }>();
    for (const m of meals) {
      const cur = nutritionByDay.get(m.dateKey) || { calories: 0, protein: 0, carbs: 0, fat: 0 };
      cur.calories += m.totals?.calories || 0;
      cur.protein += m.totals?.protein || 0;
      cur.carbs += m.totals?.carbohydrates || 0;
      cur.fat += m.totals?.fat || 0;
      nutritionByDay.set(m.dateKey, cur);
    }
    const dayCount = nutritionByDay.size || 0;
    const avgCalories = dayCount
      ? Math.round(Array.from(nutritionByDay.values()).reduce((s, d) => s + d.calories, 0) / dayCount)
      : 0;
    const avgProtein = dayCount
      ? Number((Array.from(nutritionByDay.values()).reduce((s, d) => s + d.protein, 0) / dayCount).toFixed(1))
      : 0;

    return res.json({
      success: true,
      report: {
        generatedAt: new Date().toISOString(),
        userName: user.fullName,
        period: { startKey, endKey, type: range },
        weight: {
          startingKg: startWeight,
          endingKg: endWeight,
          changeKg: weightChange,
          entriesCount: metrics.length,
        },
        workouts: {
          completedCount: completedSessions.length,
          totalMinutes: completedSessions.reduce((s, w) => s + (w.durationMinutes || 0), 0),
          sessions: completedSessions.map((s) => ({
            dateKey: s.dateKey,
            planName: s.planName,
            durationMinutes: s.durationMinutes,
          })),
        },
        nutrition: {
          daysLogged: dayCount,
          avgCalories,
          avgProtein,
          calorieTarget: user.onboarding?.targets?.calorieTarget || 0,
          proteinTarget: user.onboarding?.targets?.proteinGrams || 0,
        },
        recovery: {
          daysLogged: recoveryLogs.length,
          avgSleepHours: recoveryLogs.length
            ? Number((recoveryLogs.reduce((s, r) => s + r.sleepDurationHours, 0) / recoveryLogs.length).toFixed(1))
            : 0,
          avgSoreness: recoveryLogs.length
            ? Number((recoveryLogs.reduce((s, r) => s + r.muscleSoreness, 0) / recoveryLogs.length).toFixed(1))
            : 0,
          avgFatigue: recoveryLogs.length
            ? Number((recoveryLogs.reduce((s, r) => s + r.fatigue, 0) / recoveryLogs.length).toFixed(1))
            : 0,
        },
        personalRecords: prs.slice(0, 10),
        goals,
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to compile report data.' });
  }
});

export default router;
