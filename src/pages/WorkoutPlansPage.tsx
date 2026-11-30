import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Copy, Play, Trash2, CalendarPlus, Edit3, X } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function WorkoutPlansPage() {
  const { showToast, confirmDialog } = useToast();
  const navigate = useNavigate();

  const [plans, setPlans] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [library, setLibrary] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [schedulePlan, setSchedulePlan] = useState<any | null>(null);
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().slice(0, 10));

  const [form, setForm] = useState({
    name: '',
    description: '',
    splitType: 'Custom',
    workoutLocation: 'Gym' as 'Home' | 'Gym',
    estimatedDurationMin: 45,
    scheduledDays: ['Monday', 'Wednesday', 'Friday'] as string[],
    exercises: [] as any[],
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [plansRes, tplRes, exRes] = await Promise.all([
        api.get('/workouts/plans'),
        api.get('/workouts/templates'),
        api.get('/exercises?limit=100'),
      ]);
      setPlans(plansRes.data.plans || []);
      setTemplates(tplRes.data.templates || []);
      setLibrary(exRes.data.exercises || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load workout plans.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openNewBuilder = () => {
    setEditingId(null);
    setForm({
      name: '',
      description: '',
      splitType: 'Custom',
      workoutLocation: 'Gym',
      estimatedDurationMin: 45,
      scheduledDays: ['Monday', 'Wednesday', 'Friday'],
      exercises: [],
    });
    setShowBuilder(true);
  };

  const openEditBuilder = (plan: any) => {
    setEditingId(plan._id);
    setForm({
      name: plan.name,
      description: plan.description || '',
      splitType: plan.splitType || 'Custom',
      workoutLocation: plan.workoutLocation || 'Gym',
      estimatedDurationMin: plan.estimatedDurationMin || 45,
      scheduledDays: plan.scheduledDays || [],
      exercises: plan.exercises || [],
    });
    setShowBuilder(true);
  };

  const addExerciseToForm = (exId: string) => {
    const found = library.find((e) => e._id === exId);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      exercises: [
        ...prev.exercises,
        {
          exerciseId: found._id,
          exerciseName: found.name,
          muscleGroup: found.muscleGroup,
          targetSets: 3,
          targetReps: 10,
          targetWeightKg: 20,
          restSeconds: 90,
        },
      ],
    }));
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.exercises.length === 0) {
      showToast('Add at least one exercise to your workout plan.', 'error');
      return;
    }
    try {
      if (editingId) {
        await api.put(`/workouts/plans/${editingId}`, form);
        showToast('Workout plan updated.', 'success');
      } else {
        await api.post('/workouts/plans', form);
        showToast('Custom workout plan created.', 'success');
      }
      setShowBuilder(false);
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save workout plan.'), 'error');
    }
  };

  const handleCloneTemplate = async (tpl: any) => {
    try {
      await api.post(`/workouts/templates/${tpl._id}/clone`, { name: tpl.name });
      showToast(`Adopted "${tpl.name}" into your plans. You can customize it anytime.`, 'success');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not adopt template.'), 'error');
    }
  };

  const handleDeletePlan = async (plan: any) => {
    const ok = await confirmDialog({
      title: `Delete "${plan.name}"?`,
      description: 'This removes the plan permanently. Past completed workout sessions remain preserved.',
      confirmLabel: 'Delete Plan',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/workouts/plans/${plan._id}`);
      showToast('Workout plan deleted.', 'success');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete plan.'), 'error');
    }
  };

  const handleStartNow = async (plan: any) => {
    try {
      const res = await api.post('/workouts/sessions', {
        planId: plan._id,
        status: 'in_progress',
      });
      navigate(`/workouts/session?sessionId=${res.data.session._id}`);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not start workout session.'), 'error');
    }
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulePlan) return;
    try {
      await api.post('/workouts/sessions', {
        planId: schedulePlan._id,
        dateKey: scheduleDate,
        status: 'scheduled',
      });
      showToast(`Scheduled "${schedulePlan.name}" for ${scheduleDate}.`, 'success');
      setSchedulePlan(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to schedule workout.'), 'error');
    }
  };

  return (
    <div className="space-y-8">
      {/* User's Plans */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F5F7F5]">Your Workout Plans</h2>
            <p className="text-xs text-[#929B94] mt-0.5">Custom splits, weekly targets, and quick-start sessions</p>
          </div>
          <button
            type="button"
            onClick={openNewBuilder}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-sm font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create Plan</span>
          </button>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-4 animate-pulse">
            {[1, 2].map((i) => (
              <div key={i} className="h-44 rounded-xl bg-[#171E19] border border-[#26332B]" />
            ))}
          </div>
        ) : plans.length === 0 ? (
          <div className="rounded-xl bg-[#171E19] border border-dashed border-[#26332B] p-8 text-center">
            <p className="text-sm text-[#929B94]">
              You haven&apos;t created a custom workout plan yet. Build one from scratch or adopt a template below.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {plans.map((plan) => (
              <div key={plan._id} className="rounded-xl bg-[#171E19] border border-[#26332B] p-5 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-[#929B94] mb-1">
                    {plan.splitType} · {plan.workoutLocation} · {plan.estimatedDurationMin} min
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F5F7F5]">{plan.name}</h3>
                  {plan.description && <p className="text-xs text-[#929B94] mt-1">{plan.description}</p>}
                  <div className="mt-3 text-xs text-[#929B94] space-y-1">
                    {plan.exercises.slice(0, 4).map((ex: any, idx: number) => (
                      <div key={idx} className="flex justify-between font-mono tabular-nums">
                        <span className="text-[#F5F7F5] font-sans truncate pr-2">{ex.exerciseName}</span>
                        <span>
                          {ex.targetSets}×{ex.targetReps} {ex.targetWeightKg > 0 ? `@ ${ex.targetWeightKg}kg` : ''}
                        </span>
                      </div>
                    ))}
                    {plan.exercises.length > 4 && (
                      <div className="text-[#78E6A0]">+{plan.exercises.length - 4} more exercises</div>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#26332B] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStartNow(plan)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-xs font-semibold"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Start</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSchedulePlan(plan)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#26332B] hover:border-[#78E6A0] text-xs font-medium text-[#F5F7F5]"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Schedule</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditBuilder(plan)}
                      className="p-1.5 text-[#929B94] hover:text-[#F5F7F5]"
                      aria-label="Edit plan"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(plan)}
                      className="p-1.5 text-[#929B94] hover:text-rose-400"
                      aria-label="Delete plan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Predefined Templates */}
      <div>
        <h2 className="font-display text-xl font-bold text-[#F5F7F5] mb-1">Predefined Workout Templates</h2>
        <p className="text-xs text-[#929B94] mb-4">
          Adopt any template into your personal plans to customize sets, weights, and schedule.
        </p>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {templates.map((tpl) => (
            <div key={tpl._id} className="rounded-xl bg-[#111613] border border-[#26332B] p-5 flex flex-col justify-between">
              <div>
                <div className="text-xs text-[#78E6A0] mb-1">
                  {tpl.splitType} · {tpl.workoutLocation} · {tpl.estimatedDurationMin} min
                </div>
                <h3 className="font-display text-base font-semibold text-[#F5F7F5]">{tpl.name}</h3>
                <p className="text-xs text-[#929B94] mt-1.5 leading-relaxed">{tpl.description}</p>
                <p className="text-xs text-[#929B94] mt-3 font-mono tabular-nums">
                  {tpl.exercises.length} exercises · {tpl.scheduledDays.join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCloneTemplate(tpl)}
                className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#26332B] hover:border-[#78E6A0] text-xs font-semibold text-[#F5F7F5]"
              >
                <Copy className="w-3.5 h-3.5 text-[#78E6A0]" />
                <span>Use & Customize Template</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Plan Builder Modal */}
      {showBuilder && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#111613] border border-[#26332B] p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-[#F5F7F5]">
                {editingId ? 'Edit Workout Plan' : 'Create Workout Plan'}
              </h3>
              <button type="button" onClick={() => setShowBuilder(false)} className="text-[#929B94] hover:text-[#F5F7F5]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Plan Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Upper Body Hypertrophy"
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Split Type</label>
                  <input
                    value={form.splitType}
                    onChange={(e) => setForm({ ...form, splitType: e.target.value })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Location</label>
                  <select
                    value={form.workoutLocation}
                    onChange={(e) => setForm({ ...form, workoutLocation: e.target.value as 'Home' | 'Gym' })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                  >
                    <option value="Gym">Gym</option>
                    <option value="Home">Home</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Estimated Duration (min)</label>
                  <input
                    type="number"
                    min={10}
                    max={240}
                    value={form.estimatedDurationMin}
                    onChange={(e) => setForm({ ...form, estimatedDurationMin: Number(e.target.value) })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm font-mono tabular-nums text-[#F5F7F5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#929B94] mb-1.5">Weekly Split Days</label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          scheduledDays: prev.scheduledDays.includes(d)
                            ? prev.scheduledDays.filter((x) => x !== d)
                            : [...prev.scheduledDays, d],
                        }))
                      }
                      className={`px-2.5 py-1 rounded-md text-xs border ${
                        form.scheduledDays.includes(d)
                          ? 'bg-[#78E6A0]/15 border-[#78E6A0] text-[#78E6A0]'
                          : 'bg-[#090B0A] border-[#26332B] text-[#929B94]'
                      }`}
                    >
                      {d.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#929B94] mb-1">Add Exercise from Library</label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      addExerciseToForm(e.target.value);
                      e.target.value = '';
                    }
                  }}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                >
                  <option value="">Select exercise to append...</option>
                  {library.map((ex) => (
                    <option key={ex._id} value={ex._id}>
                      {ex.name} ({ex.muscleGroup} · {ex.equipment})
                    </option>
                  ))}
                </select>
              </div>

              {form.exercises.length > 0 && (
                <div className="space-y-2.5">
                  {form.exercises.map((ex, idx) => (
                    <div key={idx} className="rounded-lg bg-[#090B0A] border border-[#26332B] p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-[#F5F7F5]">{ex.exerciseName}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              exercises: prev.exercises.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-xs text-rose-400 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-xs">
                        <div>
                          <label className="text-[#929B94]">Sets</label>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={ex.targetSets}
                            onChange={(e) => {
                              const next = [...form.exercises];
                              next[idx] = { ...ex, targetSets: Number(e.target.value) };
                              setForm({ ...form, exercises: next });
                            }}
                            className="mt-1 w-full rounded bg-[#111613] border border-[#26332B] px-2 py-1 font-mono text-[#F5F7F5]"
                          />
                        </div>
                        <div>
                          <label className="text-[#929B94]">Reps</label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={ex.targetReps}
                            onChange={(e) => {
                              const next = [...form.exercises];
                              next[idx] = { ...ex, targetReps: Number(e.target.value) };
                              setForm({ ...form, exercises: next });
                            }}
                            className="mt-1 w-full rounded bg-[#111613] border border-[#26332B] px-2 py-1 font-mono text-[#F5F7F5]"
                          />
                        </div>
                        <div>
                          <label className="text-[#929B94]">Weight (kg)</label>
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            value={ex.targetWeightKg}
                            onChange={(e) => {
                              const next = [...form.exercises];
                              next[idx] = { ...ex, targetWeightKg: Number(e.target.value) };
                              setForm({ ...form, exercises: next });
                            }}
                            className="mt-1 w-full rounded bg-[#111613] border border-[#26332B] px-2 py-1 font-mono text-[#F5F7F5]"
                          />
                        </div>
                        <div>
                          <label className="text-[#929B94]">Rest (sec)</label>
                          <input
                            type="number"
                            min={15}
                            max={600}
                            step={15}
                            value={ex.restSeconds}
                            onChange={(e) => {
                              const next = [...form.exercises];
                              next[idx] = { ...ex, restSeconds: Number(e.target.value) };
                              setForm({ ...form, exercises: next });
                            }}
                            className="mt-1 w-full rounded bg-[#111613] border border-[#26332B] px-2 py-1 font-mono text-[#F5F7F5]"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBuilder(false)}
                  className="px-4 py-2 rounded-lg border border-[#26332B] text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-sm font-semibold"
                >
                  Save Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {schedulePlan && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#111613] border border-[#26332B] p-6">
            <h3 className="font-display text-lg font-bold text-[#F5F7F5]">Schedule Workout</h3>
            <p className="text-xs text-[#929B94] mt-1">{schedulePlan.name}</p>
            <form onSubmit={handleScheduleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs text-[#929B94] mb-1">Calendar Date</label>
                <input
                  type="date"
                  required
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSchedulePlan(null)}
                  className="px-4 py-2 rounded-lg border border-[#26332B] text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-sm font-semibold"
                >
                  Add to Calendar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
