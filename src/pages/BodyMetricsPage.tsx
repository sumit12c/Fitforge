import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Scale, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function BodyMetricsPage() {
  const { user } = useAuth();
  const { showToast, confirmDialog } = useToast();

  const [metrics, setMetrics] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [loading, setLoading] = useState(true);

  const [dateKey, setDateKey] = useState(new Date().toISOString().slice(0, 10));
  const [weightKg, setWeightKg] = useState(user?.onboarding?.personal?.currentWeightKg || 70);
  const [heightCm, setHeightCm] = useState(user?.onboarding?.personal?.heightCm || 170);
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [thighsCm, setThighsCm] = useState('');
  const [bodyFatPercent, setBodyFatPercent] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadMetrics = async () => {
    setLoading(true);
    try {
      const res = await api.get('/metrics/body');
      setMetrics(res.data.metrics || []);
      setSummary(res.data.summary || {});
      if (res.data.summary?.currentWeight) setWeightKg(res.data.summary.currentWeight);
      if (res.data.summary?.heightCm) setHeightCm(res.data.summary.heightCm);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load body metrics.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/metrics/body', {
        dateKey,
        weightKg: Number(weightKg),
        heightCm: Number(heightCm),
        waistCm: waistCm ? Number(waistCm) : undefined,
        chestCm: chestCm ? Number(chestCm) : undefined,
        armsCm: armsCm ? Number(armsCm) : undefined,
        thighsCm: thighsCm ? Number(thighsCm) : undefined,
        bodyFatPercent: bodyFatPercent ? Number(bodyFatPercent) : undefined,
        notes,
      });
      showToast('Body measurement recorded in history.', 'success');
      setNotes('');
      loadMetrics();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save measurement.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await confirmDialog({
      title: 'Delete Measurement Record?',
      description: 'This permanently removes this historical body measurement.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/metrics/body/${id}`);
      showToast('Measurement deleted.', 'success');
      loadMetrics();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete measurement.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Progression Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Starting Weight', val: summary.startingWeight != null ? `${summary.startingWeight} kg` : '—' },
          { label: 'Current Weight', val: summary.currentWeight != null ? `${summary.currentWeight} kg` : '—' },
          { label: 'Target Weight', val: summary.targetWeight != null ? `${summary.targetWeight} kg` : '—' },
          {
            label: 'Total Change',
            val:
              summary.totalChange != null
                ? `${summary.totalChange > 0 ? '+' : ''}${summary.totalChange} kg`
                : '—',
          },
          {
            label: '7-Day Average',
            val: summary.weeklyAvg != null ? `${summary.weeklyAvg} kg` : '—',
            sub:
              summary.weeklyTrend != null
                ? `vs prev wk: ${summary.weeklyTrend > 0 ? '+' : ''}${summary.weeklyTrend} kg`
                : undefined,
          },
        ].map((card) => (
          <div key={card.label} className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
            <div className="text-xs text-[#929B94]">{card.label}</div>
            <div className="mt-1.5 font-display text-xl font-bold tabular-nums text-[#F5F7F5]">{card.val}</div>
            {card.sub && <div className="text-[11px] font-mono text-[#78E6A0] mt-1">{card.sub}</div>}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 rounded-xl bg-[#171E19] border border-[#26332B] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#78E6A0]" />
            <h2 className="font-display text-lg font-bold text-[#F5F7F5]">Log Body Measurement</h2>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Date</label>
              <input
                type="date"
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-2.5 py-2 text-xs font-mono text-[#F5F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                required
                min={25}
                max={350}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-2.5 py-2 text-sm font-mono tabular-nums text-[#F5F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Height (cm)</label>
              <input
                type="number"
                min={100}
                max={250}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-2.5 py-2 text-sm font-mono tabular-nums text-[#F5F7F5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: 'Waist (cm)', val: waistCm, set: setWaistCm },
              { label: 'Chest (cm)', val: chestCm, set: setChestCm },
              { label: 'Arms (cm)', val: armsCm, set: setArmsCm },
              { label: 'Thighs (cm)', val: thighsCm, set: setThighsCm },
              { label: 'Body Fat %', val: bodyFatPercent, set: setBodyFatPercent },
            ].map((f) => (
              <div key={f.label}>
                <label className="block text-xs text-[#929B94] mb-1">{f.label}</label>
                <input
                  type="number"
                  step="0.1"
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-2.5 py-2 text-xs font-mono tabular-nums text-[#F5F7F5]"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs text-[#929B94] mb-1">Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Morning fasted check-in"
              className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-sm font-semibold"
          >
            {submitting ? 'Saving...' : 'Save Measurement'}
          </button>
        </form>

        {/* Chart */}
        <div className="lg:col-span-7 rounded-xl bg-[#171E19] border border-[#26332B] p-5">
          <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Historical Weight Chart</h3>
          <p className="text-xs text-[#929B94] mb-4">
            Weekly averages smooth out normal day-to-day hydration and sodium fluctuations.
          </p>
          {metrics.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={[...metrics].reverse()}>
                  <CartesianGrid stroke="#26332B" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="dateKey" stroke="#929B94" fontSize={11} />
                  <YAxis domain={['dataMin - 2', 'dataMax + 2']} stroke="#929B94" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111613',
                      borderColor: '#26332B',
                      borderRadius: '8px',
                      color: '#F5F7F5',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#78E6A0" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-sm text-[#929B94] border border-dashed border-[#26332B] rounded-lg">
              Log your first weight entry to build your progression trend.
            </div>
          )}
        </div>
      </div>

      {/* Historical Log Table */}
      <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
        <h3 className="font-display text-base font-semibold text-[#F5F7F5] mb-3">Measurement History</h3>
        {loading ? (
          <div className="h-24 bg-[#111613] rounded-lg animate-pulse" />
        ) : metrics.length === 0 ? (
          <p className="text-sm text-[#929B94]">No historical measurements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#26332B] text-xs text-[#929B94]">
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium text-right">Weight</th>
                  <th className="py-2 pr-4 font-medium text-right">BMI</th>
                  <th className="py-2 pr-4 font-medium text-right">Waist</th>
                  <th className="py-2 pr-4 font-medium text-right">Chest</th>
                  <th className="py-2 pr-4 font-medium text-right">Body Fat</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26332B]">
                {metrics.map((m) => (
                  <tr key={m._id}>
                    <td className="py-2.5 pr-4 font-mono text-xs tabular-nums text-[#929B94]">{m.dateKey}</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums font-medium">{m.weightKg} kg</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#78E6A0]">{m.bmi}</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#929B94]">
                      {m.waistCm ? `${m.waistCm} cm` : '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#929B94]">
                      {m.chestCm ? `${m.chestCm} cm` : '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#929B94]">
                      {m.bodyFatPercent ? `${m.bodyFatPercent}%` : '—'}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(m._id)}
                        className="p-1 text-[#929B94] hover:text-rose-400"
                        aria-label="Delete measurement"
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
