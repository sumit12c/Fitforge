import React, { useEffect, useState } from 'react';
import { Trophy, Flame, CheckCircle2, Circle } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function PersonalRecordsPage() {
  const { showToast } = useToast();
  const [records, setRecords] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalSessions: 0,
    totalMinutes: 0,
    currentStreak: 0,
    longestStreak: 0,
    totalPRs: 0,
  });
  const [milestones, setMilestones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/metrics/records');
        setRecords(res.data.records || []);
        setStats(res.data.stats || {});
        setMilestones(res.data.milestones || []);
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load personal records.'), 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
          <div className="text-xs text-[#929B94]">Current Streak</div>
          <div className="mt-1.5 font-display text-2xl font-bold font-mono tabular-nums text-[#78E6A0]">
            {stats.currentStreak} sessions
          </div>
        </div>
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
          <div className="text-xs text-[#929B94]">Longest Streak</div>
          <div className="mt-1.5 font-display text-2xl font-bold font-mono tabular-nums text-[#F5F7F5]">
            {stats.longestStreak} sessions
          </div>
        </div>
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
          <div className="text-xs text-[#929B94]">Completed Workouts</div>
          <div className="mt-1.5 font-display text-2xl font-bold font-mono tabular-nums text-[#F5F7F5]">
            {stats.totalSessions}
          </div>
        </div>
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
          <div className="text-xs text-[#929B94]">Exercises with PRs</div>
          <div className="mt-1.5 font-display text-2xl font-bold font-mono tabular-nums text-[#F5F7F5]">
            {stats.totalPRs}
          </div>
        </div>
      </div>

      {/* Personal Milestones */}
      <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
        <div className="flex items-center gap-2 mb-4">
          <Flame className="w-5 h-5 text-[#78E6A0]" />
          <h2 className="font-display text-lg font-bold text-[#F5F7F5]">Personal Milestones</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {milestones.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl border p-4 ${
                m.unlocked ? 'bg-[#111613] border-[#78E6A0]/50' : 'bg-[#090B0A] border-[#26332B]'
              }`}
            >
              <div className="flex items-center justify-between">
                {m.unlocked ? (
                  <CheckCircle2 className="w-4 h-4 text-[#78E6A0]" />
                ) : (
                  <Circle className="w-4 h-4 text-[#26332B]" />
                )}
                <span className="font-mono text-xs tabular-nums text-[#929B94]">{m.progress}</span>
              </div>
              <div className="mt-2.5 text-sm font-medium text-[#F5F7F5]">{m.title}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Exercise PR Table */}
      <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-5 h-5 text-[#78E6A0]" />
          <h2 className="font-display text-lg font-bold text-[#F5F7F5]">Exercise Personal Records</h2>
        </div>
        {loading ? (
          <div className="h-32 bg-[#111613] rounded-lg animate-pulse" />
        ) : records.length === 0 ? (
          <p className="text-sm text-[#929B94]">
            No personal records recorded yet. Complete sets during active workout sessions to automatically track new bests.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#26332B] text-xs text-[#929B94]">
                  <th className="py-2.5 pr-4 font-medium">Exercise</th>
                  <th className="py-2.5 pr-4 font-medium">Muscle Group</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Max Weight</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Max Reps</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Best Set Volume</th>
                  <th className="py-2.5 text-right font-medium">Achieved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26332B]">
                {records.map((pr) => (
                  <tr key={pr._id}>
                    <td className="py-3 pr-4 font-medium text-[#F5F7F5]">{pr.exerciseName}</td>
                    <td className="py-3 pr-4 text-xs text-[#929B94]">{pr.muscleGroup}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#78E6A0] font-semibold">
                      {pr.maxWeightKg} kg
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums">{pr.maxReps}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#929B94]">
                      {pr.bestVolume} kg·reps
                    </td>
                    <td className="py-3 text-right font-mono text-xs tabular-nums text-[#929B94]">
                      {new Date(pr.achievedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
