import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, Library, ClipboardList, Play, CalendarDays, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function WorkoutsHubPage() {
  const { showToast, confirmDialog } = useToast();
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSessions = async () => {
    try {
      const res = await api.get('/workouts/sessions?limit=30');
      setSessions(res.data.sessions || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load workout history.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleDelete = async (id: string) => {
    const ok = await confirmDialog({
      title: 'Delete Workout Session?',
      description: 'This permanently removes the logged workout record from your history.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/workouts/sessions/${id}`);
      showToast('Workout session removed.', 'success');
      loadSessions();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete session.'), 'error');
    }
  };

  const completed = sessions.filter((s) => s.status === 'completed');

  return (
    <div className="space-y-6">
      {/* Banner Header */}
      <div className="relative rounded-2xl overflow-hidden border border-[#26332B] bg-[#111613]">
        <img
          src="/src/assets/images/fitforge_workout_banner_1796038543226.jpg"
          alt="Strength equipment in dark studio"
          referrerPolicy="no-referrer"
          className="w-full h-44 sm:h-52 object-cover opacity-35"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090B0A] via-[#090B0A]/80 to-transparent p-6 sm:p-8 flex flex-col justify-end">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7F5]">Training & Workout Hub</h2>
          <p className="text-sm text-[#929B94] mt-1 max-w-xl">
            Build custom splits, customize predefined templates, track active sets with a rest timer, and review progressive overload.
          </p>
        </div>
      </div>

      {/* Module Quick Links */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/workouts/session"
          className="rounded-xl bg-[#171E19] border border-[#26332B] hover:border-[#78E6A0] p-5 transition-colors"
        >
          <Play className="w-5 h-5 text-[#78E6A0]" />
          <h3 className="mt-3 font-display text-base font-semibold text-[#F5F7F5]">Active Session</h3>
          <p className="mt-1 text-xs text-[#929B94]">Log sets, reps, weights, and rest timer live.</p>
        </Link>

        <Link
          to="/workouts/plans"
          className="rounded-xl bg-[#171E19] border border-[#26332B] hover:border-[#78E6A0] p-5 transition-colors"
        >
          <ClipboardList className="w-5 h-5 text-[#78E6A0]" />
          <h3 className="mt-3 font-display text-base font-semibold text-[#F5F7F5]">Workout Plans</h3>
          <p className="mt-1 text-xs text-[#929B94]">Create custom splits or adopt templates.</p>
        </Link>

        <Link
          to="/workouts/library"
          className="rounded-xl bg-[#171E19] border border-[#26332B] hover:border-[#78E6A0] p-5 transition-colors"
        >
          <Library className="w-5 h-5 text-[#78E6A0]" />
          <h3 className="mt-3 font-display text-base font-semibold text-[#F5F7F5]">Exercise Library</h3>
          <p className="mt-1 text-xs text-[#929B94]">Search movements by muscle group and form.</p>
        </Link>

        <Link
          to="/calendar"
          className="rounded-xl bg-[#171E19] border border-[#26332B] hover:border-[#78E6A0] p-5 transition-colors"
        >
          <CalendarDays className="w-5 h-5 text-[#78E6A0]" />
          <h3 className="mt-3 font-display text-base font-semibold text-[#F5F7F5]">Workout Calendar</h3>
          <p className="mt-1 text-xs text-[#929B94]">Schedule sessions, rest days, and check status.</p>
        </Link>
      </div>

      {/* Workout History Table */}
      <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#F5F7F5]">Workout History</h3>
            <p className="text-xs text-[#929B94]">
              {completed.length} completed · {sessions.length} total sessions recorded
            </p>
          </div>
          <Link
            to="/workouts/session"
            className="px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-xs font-semibold whitespace-nowrap"
          >
            New Session
          </Link>
        </div>

        {loading ? (
          <div className="space-y-2 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-[#111613]" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-[#26332B] rounded-lg">
            <Dumbbell className="w-7 h-7 text-[#929B94] mx-auto mb-2" />
            <p className="text-sm text-[#929B94]">No workout sessions logged yet.</p>
            <Link
              to="/workouts/plans"
              className="inline-block mt-3 px-4 py-2 rounded-lg border border-[#26332B] text-xs font-medium text-[#78E6A0]"
            >
              Choose a Workout Plan
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#26332B] text-xs text-[#929B94]">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Session</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Sets Done</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Total Reps</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Duration</th>
                  <th className="py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26332B]">
                {sessions.map((s) => {
                  const setsCompleted = (s.exercises || []).reduce(
                    (acc: number, ex: any) => acc + (ex.sets || []).filter((st: any) => st.completed).length,
                    0
                  );
                  const totalReps = (s.exercises || []).reduce(
                    (acc: number, ex: any) =>
                      acc +
                      (ex.sets || [])
                        .filter((st: any) => st.completed)
                        .reduce((r: number, st: any) => r + (st.actualReps || 0), 0),
                    0
                  );

                  return (
                    <tr key={s._id} className="hover:bg-[#111613]/60">
                      <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[#929B94]">{s.dateKey}</td>
                      <td className="py-3 pr-4 font-medium text-[#F5F7F5]">{s.planName}</td>
                      <td className="py-3 pr-4 text-xs capitalize text-[#929B94]">{s.status.replace('_', ' ')}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#F5F7F5]">{setsCompleted}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#F5F7F5]">{totalReps}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#929B94]">
                        {s.durationMinutes ? `${s.durationMinutes} min` : '—'}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {['scheduled', 'in_progress', 'paused'].includes(s.status) && (
                            <Link
                              to={`/workouts/session?sessionId=${s._id}`}
                              className="text-xs text-[#78E6A0] hover:underline"
                            >
                              Resume
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(s._id)}
                            className="p-1 text-[#929B94] hover:text-rose-400"
                            aria-label="Delete session"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
