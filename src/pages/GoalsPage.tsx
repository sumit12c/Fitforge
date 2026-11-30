import React, { useEffect, useState } from 'react';
import { Target, Plus, Trash2, Check } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function GoalsPage() {
  const { showToast, confirmDialog } = useToast();
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'strength',
    startValue: 40,
    currentValue: 40,
    targetValue: 60,
    unit: 'kg',
    targetDate: '',
    notes: '',
  });

  const loadGoals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/metrics/goals');
      setGoals(res.data.goals || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load goals.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGoals();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/metrics/goals', form);
      showToast('Goal created.', 'success');
      setShowForm(false);
      setForm({
        title: '',
        category: 'strength',
        startValue: 40,
        currentValue: 40,
        targetValue: 60,
        unit: 'kg',
        targetDate: '',
        notes: '',
      });
      loadGoals();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to create goal.'), 'error');
    }
  };

  const handleUpdateProgress = async (goal: any, nextVal: number) => {
    try {
      const status =
        (goal.targetValue >= goal.startValue && nextVal >= goal.targetValue) ||
        (goal.targetValue < goal.startValue && nextVal <= goal.targetValue)
          ? 'completed'
          : 'active';
      await api.put(`/metrics/goals/${goal._id}`, { currentValue: nextVal, status });
      showToast('Goal progress updated.', 'success');
      loadGoals();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update goal.'), 'error');
    }
  };

  const handleDelete = async (goal: any) => {
    const ok = await confirmDialog({
      title: `Delete "${goal.title}"?`,
      description: 'This permanently deletes this fitness goal.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/metrics/goals/${goal._id}`);
      showToast('Goal deleted.', 'success');
      loadGoals();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete goal.'), 'error');
    }
  };

  const computePct = (g: any) => {
    const span = g.targetValue - g.startValue;
    if (span === 0) return g.currentValue === g.targetValue ? 100 : 0;
    const raw = ((g.currentValue - g.startValue) / span) * 100;
    return Math.max(0, Math.min(100, Math.round(raw)));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F5F7F5]">Fitness Goals</h2>
          <p className="text-xs text-[#929B94] mt-1">Track weight, strength, consistency, nutrition, and recovery targets.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>New Goal</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-xl bg-[#171E19] border border-[#26332B] p-5 space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#929B94] mb-1">Goal Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Bench Press 80 kg"
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
              >
                <option value="weight">Weight</option>
                <option value="strength">Strength</option>
                <option value="consistency">Consistency</option>
                <option value="nutrition">Nutrition</option>
                <option value="recovery">Recovery</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Unit</label>
              <input
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Start Value</label>
              <input
                type="number"
                step="0.1"
                value={form.startValue}
                onChange={(e) => setForm({ ...form, startValue: Number(e.target.value) })}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm font-mono text-[#F5F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Current Value</label>
              <input
                type="number"
                step="0.1"
                value={form.currentValue}
                onChange={(e) => setForm({ ...form, currentValue: Number(e.target.value) })}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm font-mono text-[#F5F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Target Value</label>
              <input
                type="number"
                step="0.1"
                value={form.targetValue}
                onChange={(e) => setForm({ ...form, targetValue: Number(e.target.value) })}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm font-mono text-[#F5F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#929B94] mb-1">Target Date</label>
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-[#26332B] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-sm font-semibold">
              Save Goal
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid md:grid-cols-2 gap-4 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-[#171E19] border border-[#26332B]" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <div className="rounded-xl bg-[#171E19] border border-dashed border-[#26332B] p-10 text-center">
          <Target className="w-7 h-7 text-[#929B94] mx-auto mb-2" />
          <p className="text-sm text-[#929B94]">No goals created yet. Add a target above to track progress.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {goals.map((g) => {
            const pct = computePct(g);
            return (
              <div key={g._id} className="rounded-xl bg-[#171E19] border border-[#26332B] p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#78E6A0] capitalize">
                      {g.category} · {g.status}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#F5F7F5] mt-0.5">{g.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(g)}
                    className="p-1 text-[#929B94] hover:text-rose-400"
                    aria-label="Delete goal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono tabular-nums mb-1.5">
                    <span className="text-[#929B94]">
                      {g.currentValue} / {g.targetValue} {g.unit}
                    </span>
                    <span className="text-[#78E6A0]">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#090B0A] overflow-hidden">
                    <div className="h-full bg-[#78E6A0]" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#26332B]">
                  <span className="text-xs text-[#929B94]">Update current value:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.1"
                      defaultValue={g.currentValue}
                      onBlur={(e) => {
                        const val = Number(e.target.value);
                        if (val !== g.currentValue) handleUpdateProgress(g, val);
                      }}
                      className="w-24 rounded bg-[#090B0A] border border-[#26332B] px-2.5 py-1 text-xs font-mono text-[#F5F7F5]"
                    />
                    {g.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateProgress(g, g.targetValue)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#26332B] hover:border-[#78E6A0] text-xs text-[#78E6A0]"
                      >
                        <Check className="w-3 h-3" />
                        <span>Complete</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
