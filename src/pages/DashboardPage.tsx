import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import {
  Scale,
  Flame,
  Droplets,
  Dumbbell,
  Moon,
  Trophy,
  CalendarDays,
  CheckCircle2,
  Circle,
  Bell,
  Plus,
} from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface DashboardData {
  todayKey: string;
  overview: {
    currentWeightKg: number | null;
    targetWeightKg: number | null;
    caloriesConsumed: number;
    calorieTarget: number;
    caloriesRemaining: number;
    proteinConsumed: number;
    proteinTarget: number;
    carbsConsumed: number;
    carbsTarget: number;
    fatConsumed: number;
    fatTarget: number;
    waterMl: number;
    waterTargetMl: number;
    todaysWorkout: any;
    sleepDurationHours: number | null;
    recoveryStatus: 'optimal' | 'moderate' | 'caution' | null;
    recoverySummary: string | null;
    workoutStreak: number;
    dailyChecks: Array<{ label: string; done: boolean }>;
    completionPct: number;
  };
  charts: {
    weeklyActivity: Array<{ dateKey: string; label: string; workouts: number; minutes: number }>;
    weightProgression: Array<{ dateKey: string; weightKg: number; bmi: number }>;
  };
  widgets: {
    recentPRs: Array<{ _id: string; exerciseName: string; maxWeightKg: number; maxReps: number; achievedAt: string }>;
    upcomingSessions: Array<{ _id: string; dateKey: string; planName: string; status: string }>;
    pendingNotifications: Array<{ _id: string; title: string; message: string; actionUrl?: string }>;
    activeGoals: Array<{ _id: string; title: string; currentValue: number; targetValue: number; unit: string }>;
  };
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingWater, setAddingWater] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setError(null);
      const res = await api.get('/analytics/dashboard');
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickWater = async () => {
    setAddingWater(true);
    try {
      await api.post('/nutrition/water', { waterMl: 250 });
      showToast('Added 250 ml water intake.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not log water.'), 'error');
    } finally {
      setAddingWater(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-[#171E19] border border-[#26332B]" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-xl bg-[#171E19] border border-[#26332B]" />
          <div className="h-72 rounded-xl bg-[#171E19] border border-[#26332B]" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-8 text-center">
        <p className="text-sm text-rose-300">{error || 'Dashboard data unavailable.'}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-4 px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-sm font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const { overview, charts, widgets } = data;
  const calPct = Math.min(100, Math.round((overview.caloriesConsumed / Math.max(1, overview.calorieTarget)) * 100));
  const proteinPct = Math.min(100, Math.round((overview.proteinConsumed / Math.max(1, overview.proteinTarget)) * 100));
  const carbsPct = Math.min(100, Math.round((overview.carbsConsumed / Math.max(1, overview.carbsTarget)) * 100));
  const fatPct = Math.min(100, Math.round((overview.fatConsumed / Math.max(1, overview.fatTarget)) * 100));

  const checkInReminder = widgets.pendingNotifications[0];

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Check-in */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7F5]">
            Welcome back, {user?.fullName?.split(' ')[0]}
          </h2>
          <p className="text-sm text-[#929B94] mt-1">
            {data.todayKey} · Streak: <span className="font-mono tabular-nums text-[#78E6A0]">{overview.workoutStreak}</span> sessions · Daily check-ins: <span className="font-mono tabular-nums text-[#F5F7F5]">{overview.completionPct}%</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            to="/nutrition"
            className="px-3.5 py-2 rounded-lg border border-[#26332B] bg-[#111613] hover:bg-[#171E19] text-xs sm:text-sm font-medium text-[#F5F7F5] whitespace-nowrap"
          >
            Log Meal
          </Link>
          <Link
            to="/body-metrics"
            className="px-3.5 py-2 rounded-lg border border-[#26332B] bg-[#111613] hover:bg-[#171E19] text-xs sm:text-sm font-medium text-[#F5F7F5] whitespace-nowrap"
          >
            Log Weight
          </Link>
          <Link
            to="/recovery"
            className="px-3.5 py-2 rounded-lg border border-[#26332B] bg-[#111613] hover:bg-[#171E19] text-xs sm:text-sm font-medium text-[#F5F7F5] whitespace-nowrap"
          >
            Log Recovery
          </Link>
        </div>
      </div>

      {/* Pending Daily Check-In Reminder */}
      {checkInReminder && (
        <div className="rounded-xl bg-[#171E19] border border-[#78E6A0]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-[#78E6A0] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-[#F5F7F5]">{checkInReminder.title}</h3>
              <p className="text-xs text-[#929B94] mt-0.5">{checkInReminder.message}</p>
            </div>
          </div>
          <Link
            to={checkInReminder.actionUrl || '/body-metrics'}
            className="px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-xs font-semibold whitespace-nowrap self-start sm:self-center"
          >
            Record Weight
          </Link>
        </div>
      )}

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Weight */}
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
          <div className="flex items-center justify-between text-xs text-[#929B94]">
            <span>Body Weight</span>
            <Scale className="w-4 h-4 text-[#78E6A0]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-[#F5F7F5]">
              {overview.currentWeightKg !== null ? `${overview.currentWeightKg} kg` : 'Not logged'}
            </span>
            {overview.targetWeightKg !== null && (
              <span className="text-xs text-[#929B94] tabular-nums">Target {overview.targetWeightKg} kg</span>
            )}
          </div>
          <p className="mt-2 text-xs text-[#929B94]">
            <Link to="/body-metrics" className="text-[#78E6A0] hover:underline">
              View progression & BMI
            </Link>
          </p>
        </div>

        {/* Calories */}
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
          <div className="flex items-center justify-between text-xs text-[#929B94]">
            <span>Calories Today</span>
            <Flame className="w-4 h-4 text-[#78E6A0]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-[#F5F7F5]">
              {overview.caloriesConsumed}
            </span>
            <span className="text-xs text-[#929B94] tabular-nums">/ {overview.calorieTarget} kcal</span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-[#090B0A] overflow-hidden">
            <div className="h-full bg-[#78E6A0] transition-all" style={{ width: `${calPct}%` }} />
          </div>
          <p className="mt-2 text-xs text-[#929B94] tabular-nums">
            {overview.caloriesRemaining} kcal remaining
          </p>
        </div>

        {/* Water & Sleep */}
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
          <div className="flex items-center justify-between text-xs text-[#929B94]">
            <span>Hydration & Sleep</span>
            <Droplets className="w-4 h-4 text-[#78E6A0]" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-[#F5F7F5]">
              {(overview.waterMl / 1000).toFixed(2)} L
            </span>
            <button
              type="button"
              disabled={addingWater}
              onClick={handleQuickWater}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#26332B] bg-[#111613] hover:border-[#78E6A0] text-xs font-medium text-[#78E6A0]"
            >
              <Plus className="w-3 h-3" />
              <span>250ml</span>
            </button>
          </div>
          <p className="mt-2 text-xs text-[#929B94] tabular-nums flex items-center gap-1.5">
            <Moon className="w-3.5 h-3.5 text-[#929B94]" />
            <span>
              Sleep: {overview.sleepDurationHours !== null ? `${overview.sleepDurationHours} hrs` : 'Not logged today'}
            </span>
          </p>
        </div>

        {/* Today's Workout & Recovery */}
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
          <div className="flex items-center justify-between text-xs text-[#929B94]">
            <span>Today&apos;s Training</span>
            <Dumbbell className="w-4 h-4 text-[#78E6A0]" />
          </div>
          <div className="mt-3 font-display text-lg font-bold text-[#F5F7F5] truncate">
            {overview.todaysWorkout ? overview.todaysWorkout.planName : 'No session scheduled'}
          </div>
          <p className="mt-2 text-xs text-[#929B94] capitalize">
            {overview.todaysWorkout
              ? `Status: ${overview.todaysWorkout.status.replace('_', ' ')}`
              : 'Schedule from your plans or start a quick workout'}
            {overview.recoveryStatus ? ` · Recovery: ${overview.recoveryStatus}` : ''}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Weekly Workout Activity */}
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Weekly Workout Activity</h3>
              <p className="text-xs text-[#929B94]">Completed training minutes over the last 7 days</p>
            </div>
            <Link to="/workouts" className="text-xs text-[#78E6A0] hover:underline">
              Open Workouts
            </Link>
          </div>
          {charts.weeklyActivity.some((d) => d.minutes > 0) ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.weeklyActivity}>
                  <CartesianGrid stroke="#26332B" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="#929B94" fontSize={12} tickLine={false} />
                  <YAxis stroke="#929B94" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111613',
                      borderColor: '#26332B',
                      borderRadius: '8px',
                      color: '#F5F7F5',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="minutes" name="Minutes" fill="#78E6A0" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-[#26332B] rounded-lg p-6">
              <p className="text-sm text-[#929B94]">No completed workouts recorded in the last 7 days.</p>
              <Link
                to="/workouts/session"
                className="mt-3 px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-xs font-semibold"
              >
                Start First Session
              </Link>
            </div>
          )}
        </div>

        {/* Weight Progression */}
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Weight Progression</h3>
              <p className="text-xs text-[#929B94]">Last 30 days historical entries (kg)</p>
            </div>
            <Link to="/body-metrics" className="text-xs text-[#78E6A0] hover:underline">
              Log Measurement
            </Link>
          </div>
          {charts.weightProgression.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.weightProgression}>
                  <CartesianGrid stroke="#26332B" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="dateKey" stroke="#929B94" fontSize={11} tickLine={false} />
                  <YAxis domain={['dataMin - 2', 'dataMax + 2']} stroke="#929B94" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111613',
                      borderColor: '#26332B',
                      borderRadius: '8px',
                      color: '#F5F7F5',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#78E6A0" strokeWidth={2} dot={{ r: 3, fill: '#78E6A0' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-[#26332B] rounded-lg p-6">
              <p className="text-sm text-[#929B94]">No weight entries logged yet.</p>
              <Link
                to="/body-metrics"
                className="mt-3 px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-xs font-semibold"
              >
                Add Weight Entry
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Widgets Grid */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        {/* Nutrition Macro Overview */}
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Nutrition Overview</h3>
            <Link to="/nutrition" className="text-xs text-[#78E6A0] hover:underline">
              Manage Meals
            </Link>
          </div>
          <div className="space-y-4">
            {[
              { label: 'Protein', val: overview.proteinConsumed, target: overview.proteinTarget, pct: proteinPct, color: '#78E6A0' },
              { label: 'Carbohydrates', val: overview.carbsConsumed, target: overview.carbsTarget, pct: carbsPct, color: '#35C878' },
              { label: 'Fat', val: overview.fatConsumed, target: overview.fatTarget, pct: fatPct, color: '#929B94' },
            ].map((m) => (
              <div key={m.label}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#929B94]">{m.label}</span>
                  <span className="font-mono tabular-nums text-[#F5F7F5]">
                    {m.val}g / {m.target}g
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#090B0A] overflow-hidden">
                  <div className="h-full transition-all" style={{ width: `${m.pct}%`, backgroundColor: m.color }} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-[#26332B]">
            <h4 className="text-xs font-medium text-[#929B94] mb-2.5">Daily Completion Checklist</h4>
            <div className="space-y-2">
              {overview.dailyChecks.map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-xs">
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#78E6A0] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#26332B] shrink-0" />
                  )}
                  <span className={item.done ? 'text-[#F5F7F5]' : 'text-[#929B94]'}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Upcoming Scheduled Workouts */}
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Upcoming Schedule</h3>
            <Link to="/calendar" className="text-xs text-[#78E6A0] hover:underline flex items-center gap-1">
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Calendar</span>
            </Link>
          </div>
          {widgets.upcomingSessions.length > 0 ? (
            <div className="divide-y divide-[#26332B]">
              {widgets.upcomingSessions.map((s) => (
                <div key={s._id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F5F7F5] truncate">{s.planName}</p>
                    <p className="text-xs text-[#929B94] font-mono tabular-nums mt-0.5">
                      {s.dateKey} · {s.status.replace('_', ' ')}
                    </p>
                  </div>
                  <Link
                    to={`/workouts/session?sessionId=${s._id}`}
                    className="px-3 py-1.5 rounded-lg border border-[#26332B] hover:border-[#78E6A0] text-xs font-medium text-[#78E6A0] whitespace-nowrap"
                  >
                    Open
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm text-[#929B94]">No upcoming workouts scheduled.</p>
              <Link
                to="/workouts/plans"
                className="inline-block mt-3 px-4 py-2 rounded-lg border border-[#26332B] hover:border-[#78E6A0] text-xs font-medium text-[#78E6A0]"
              >
                Browse Workout Plans
              </Link>
            </div>
          )}
        </div>

        {/* Recent Personal Records */}
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Recent Personal Records</h3>
            <Link to="/records" className="text-xs text-[#78E6A0] hover:underline flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5" />
              <span>All PRs</span>
            </Link>
          </div>
          {widgets.recentPRs.length > 0 ? (
            <div className="divide-y divide-[#26332B]">
              {widgets.recentPRs.map((pr) => (
                <div key={pr._id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F5F7F5] truncate">{pr.exerciseName}</p>
                    <p className="text-xs text-[#929B94] font-mono tabular-nums mt-0.5">
                      {new Date(pr.achievedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums text-xs">
                    <div className="font-semibold text-[#78E6A0]">{pr.maxWeightKg} kg</div>
                    <div className="text-[#929B94]">{pr.maxReps} max reps</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm text-[#929B94]">Complete workout sets to record your first personal bests.</p>
              <Link
                to="/workouts/session"
                className="inline-block mt-3 px-4 py-2 rounded-lg border border-[#26332B] hover:border-[#78E6A0] text-xs font-medium text-[#78E6A0]"
              >
                Start Tracking
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
