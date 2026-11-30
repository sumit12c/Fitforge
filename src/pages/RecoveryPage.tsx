import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { HeartPulse, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function RecoveryPage() {
  const { showToast, confirmDialog } = useToast();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [dateKey, setDateKey] = useState(new Date().toISOString().slice(0, 10));
  const [sleepDurationHours, setSleepDurationHours] = useState(7.5);
  const [sleepQuality, setSleepQuality] = useState(7);
  const [muscleSoreness, setMuscleSoreness] = useState(4);
  const [fatigue, setFatigue] = useState(4);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/recovery');
      setLogs(res.data.logs || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load recovery logs.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/recovery', {
        dateKey,
        sleepDurationHours,
        sleepQuality,
        muscleSoreness,
        fatigue,
        notes,
      });
      showToast('Recovery check-in saved.', 'success');
      setNotes('');
      loadLogs();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save recovery log.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await confirmDialog({
      title: 'Delete Recovery Entry?',
      description: 'This permanently deletes this recovery check-in.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/recovery/${id}`);
      showToast('Recovery log deleted.', 'success');
      loadLogs();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete entry.'), 'error');
    }
  };

  const latest = logs[0];

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Check-in Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 rounded-xl bg-[#171E19] border border-[#26332B] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <HeartPulse className="w-5 h-5 text-[#78E6A0]" />
            <h2 className="font-display text-lg font-bold text-[#F5F7F5]">Daily Recovery Check-In</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Date</label>
              <input
                type="date"
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm font-mono text-[#F5F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Sleep Duration (hours)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={24}
                value={sleepDurationHours}
                onChange={(e) => setSleepDurationHours(Number(e.target.value))}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm font-mono tabular-nums text-[#F5F7F5]"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#929B94]">Sleep Quality (1–10)</span>
              <span className="font-mono text-[#78E6A0]">{sleepQuality}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={sleepQuality}
              onChange={(e) => setSleepQuality(Number(e.target.value))}
              className="w-full accent-[#78E6A0]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#929B94]">Muscle Soreness (1–10)</span>
              <span className="font-mono text-[#F5F7F5]">{muscleSoreness}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={muscleSoreness}
              onChange={(e) => setMuscleSoreness(Number(e.target.value))}
              className="w-full accent-[#78E6A0]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#929B94]">Fatigue Level (1–10)</span>
              <span className="font-mono text-[#F5F7F5]">{fatigue}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={fatigue}
              onChange={(e) => setFatigue(Number(e.target.value))}
              className="w-full accent-[#78E6A0]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#929B94] mb-1">Recovery Notes (Optional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Joint stiffness, energy level, travel fatigue..."
              className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-sm font-semibold"
          >
            {submitting ? 'Saving...' : 'Save Recovery Check-In'}
          </button>
        </form>

        {/* Guidance + Trends Chart */}
        <div className="lg:col-span-7 space-y-6">
          {latest && (
            <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
              <div className="text-xs text-[#929B94]">
                Latest Rule-Based Training Guidance · {latest.dateKey} · Level:{' '}
                <span className="font-semibold capitalize text-[#78E6A0]">{latest.guidanceLevel}</span>
              </div>
              <p className="mt-2 text-sm text-[#F5F7F5] leading-relaxed">{latest.guidanceSummary}</p>
              <p className="mt-2 text-[11px] text-[#929B94]">
                Note: Transparent rule-based training guidance only, not a medical evaluation.
              </p>
            </div>
          )}

          <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
            <h3 className="font-display text-base font-semibold text-[#F5F7F5] mb-3">
              Sleep & Soreness Trend
            </h3>
            {logs.length > 0 ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={[...logs].reverse()}>
                    <CartesianGrid stroke="#26332B" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="dateKey" stroke="#929B94" fontSize={11} />
                    <YAxis stroke="#929B94" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111613',
                        borderColor: '#26332B',
                        borderRadius: '8px',
                        color: '#F5F7F5',
                        fontSize: '12px',
                      }}
                    />
                    <Line type="monotone" dataKey="sleepDurationHours" name="Sleep (hrs)" stroke="#78E6A0" strokeWidth={2} />
                    <Line type="monotone" dataKey="muscleSoreness" name="Soreness (1-10)" stroke="#F59E0B" strokeWidth={2} />
                    <Line type="monotone" dataKey="fatigue" name="Fatigue (1-10)" stroke="#929B94" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-sm text-[#929B94] border border-dashed border-[#26332B] rounded-lg">
                Log your first recovery check-in to view sleep and soreness trends.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
        <h3 className="font-display text-base font-semibold text-[#F5F7F5] mb-3">Recovery History</h3>
        {loading ? (
          <div className="h-24 bg-[#111613] rounded-lg animate-pulse" />
        ) : logs.length === 0 ? (
          <p className="text-sm text-[#929B94]">No recovery entries logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#26332B] text-xs text-[#929B94]">
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium text-right">Sleep</th>
                  <th className="py-2 pr-4 font-medium text-right">Quality</th>
                  <th className="py-2 pr-4 font-medium text-right">Soreness</th>
                  <th className="py-2 pr-4 font-medium text-right">Fatigue</th>
                  <th className="py-2 pr-4 font-medium">Guidance</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26332B]">
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td className="py-2.5 pr-4 font-mono text-xs tabular-nums text-[#929B94]">{l.dateKey}</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{l.sleepDurationHours}h</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{l.sleepQuality}/10</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{l.muscleSoreness}/10</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{l.fatigue}/10</td>
                    <td className="py-2.5 pr-4 text-xs capitalize text-[#78E6A0]">{l.guidanceLevel}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(l._id)}
                        className="p-1 text-[#929B94] hover:text-rose-400"
                        aria-label="Delete recovery log"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
