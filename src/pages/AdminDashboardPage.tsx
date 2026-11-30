import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Users, Dumbbell, Utensils, Activity, Trash2, Plus, Shield } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function AdminDashboardPage() {
  const location = useLocation();
  const { showToast, confirmDialog } = useToast();

  const tab = location.pathname.includes('/admin/users')
    ? 'users'
    : location.pathname.includes('/admin/exercises')
    ? 'exercises'
    : location.pathname.includes('/admin/foods')
    ? 'foods'
    : location.pathname.includes('/admin/analytics')
    ? 'analytics'
    : 'overview';

  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [exercises, setExercises] = useState<any[]>([]);
  const [foods, setFoods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [newEx, setNewEx] = useState({
    name: '',
    muscleGroup: 'Chest',
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    description: '',
    instructions: '',
  });
  const [newFood, setNewFood] = useState({
    name: '',
    category: 'Grains & Breads',
    servingSize: '100g',
    calories: 150,
    protein: 6,
    carbohydrates: 25,
    fat: 3,
    fiber: 2,
    isIndianStaple: true,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ovRes, usrRes, exRes, fdRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users', { params: { search: userSearch } }),
        api.get('/exercises?limit=100'),
        api.get('/nutrition/foods'),
      ]);
      setOverview(ovRes.data);
      setUsers(usrRes.data.users || []);
      setExercises(exRes.data.exercises || []);
      setFoods(fdRes.data.foods || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load admin console.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [tab]);

  const handleToggleSuspend = async (u: any) => {
    const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
    const ok = await confirmDialog({
      title: `${nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'} ${u.email}?`,
      description:
        nextStatus === 'suspended'
          ? 'The user will be blocked from signing in until reactivated.'
          : 'The user will regain normal platform access.',
      confirmLabel: nextStatus === 'suspended' ? 'Suspend User' : 'Reactivate User',
      destructive: nextStatus === 'suspended',
    });
    if (!ok) return;
    try {
      await api.put(`/admin/users/${u._id}/status`, { status: nextStatus });
      showToast(`User status updated to ${nextStatus}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update user status.'), 'error');
    }
  };

  const handleToggleRole = async (u: any) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    const ok = await confirmDialog({
      title: `Change role for ${u.email} to ${nextRole}?`,
      description: 'Administrators have access to user management, exercise catalog, and food catalog.',
      confirmLabel: 'Confirm Role Change',
    });
    if (!ok) return;
    try {
      await api.put(`/admin/users/${u._id}/role`, { role: nextRole });
      showToast(`Updated role to ${nextRole}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update role.'), 'error');
    }
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/exercises', {
        ...newEx,
        instructions: newEx.instructions.split('\n').map((s) => s.trim()).filter(Boolean),
      });
      showToast('Exercise added to catalog.', 'success');
      setNewEx({ name: '', muscleGroup: 'Chest', equipment: 'Barbell', difficulty: 'Intermediate', description: '', instructions: '' });
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to add exercise.'), 'error');
    }
  };

  const handleDeleteExercise = async (ex: any) => {
    const ok = await confirmDialog({
      title: `Delete "${ex.name}"?`,
      description: 'This removes the exercise from the global library.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/admin/exercises/${ex._id}`);
      showToast('Exercise deleted.', 'success');
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete exercise.'), 'error');
    }
  };

  const handleCreateFood = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/foods', newFood);
      showToast('Verified food item added.', 'success');
      setNewFood({
        name: '',
        category: 'Grains & Breads',
        servingSize: '100g',
        calories: 150,
        protein: 6,
        carbohydrates: 25,
        fat: 3,
        fiber: 2,
        isIndianStaple: true,
      });
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to add food item.'), 'error');
    }
  };

  const handleDeleteFood = async (f: any) => {
    const ok = await confirmDialog({
      title: `Delete "${f.name}"?`,
      description: 'This removes the food item from the catalog.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/admin/foods/${f._id}`);
      showToast('Food item deleted.', 'success');
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete food item.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-[#78E6A0]" />
          <h2 className="font-display text-2xl font-bold text-[#F5F7F5]">Admin Console</h2>
        </div>

        <nav className="flex flex-wrap gap-1 p-1 rounded-lg bg-[#111613] border border-[#26332B]">
          {[
            { to: '/admin', label: 'Overview', key: 'overview' },
            { to: '/admin/users', label: 'Users', key: 'users' },
            { to: '/admin/exercises', label: 'Exercises', key: 'exercises' },
            { to: '/admin/foods', label: 'Foods', key: 'foods' },
            { to: '/admin/analytics', label: 'Audit & Stats', key: 'analytics' },
          ].map((item) => (
            <Link
              key={item.key}
              to={item.to}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                tab === item.key ? 'bg-[#78E6A0] text-[#090B0A] font-semibold' : 'text-[#929B94] hover:text-[#F5F7F5]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {loading && !overview ? (
        <div className="h-48 rounded-xl bg-[#171E19] border border-[#26332B] animate-pulse" />
      ) : (
        <>
          {(tab === 'overview' || tab === 'analytics') && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#929B94]">
                    <span>Total Users</span>
                    <Users className="w-4 h-4 text-[#78E6A0]" />
                  </div>
                  <div className="mt-2 font-display text-2xl font-bold font-mono tabular-nums">
                    {overview.stats.totalUsers}
                  </div>
                  <div className="text-xs text-[#929B94] mt-0.5">
                    {overview.stats.activeUsers} active · {overview.stats.suspendedUsers} suspended
                  </div>
                </div>
                <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#929B94]">
                    <span>Workout Sessions</span>
                    <Activity className="w-4 h-4 text-[#78E6A0]" />
                  </div>
                  <div className="mt-2 font-display text-2xl font-bold font-mono tabular-nums">
                    {overview.stats.totalSessions}
                  </div>
                  <div className="text-xs text-[#929B94] mt-0.5">
                    {overview.stats.recentSessionsCount} in last 7 days
                  </div>
                </div>
                <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#929B94]">
                    <span>Exercise Library</span>
                    <Dumbbell className="w-4 h-4 text-[#78E6A0]" />
                  </div>
                  <div className="mt-2 font-display text-2xl font-bold font-mono tabular-nums">
                    {overview.stats.exerciseCount}
                  </div>
                </div>
                <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#929B94]">
                    <span>Food Entries / Catalog</span>
                    <Utensils className="w-4 h-4 text-[#78E6A0]" />
                  </div>
                  <div className="mt-2 font-display text-2xl font-bold font-mono tabular-nums">
                    {overview.stats.totalMeals} / {overview.stats.foodCount}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
                <h3 className="font-display text-base font-semibold text-[#F5F7F5] mb-3">
                  Administrative Audit Log
                </h3>
                {overview.recentLogs?.length === 0 ? (
                  <p className="text-xs text-[#929B94]">No administrative actions recorded yet.</p>
                ) : (
                  <div className="divide-y divide-[#26332B] text-xs">
                    {overview.recentLogs.map((log: any) => (
                      <div key={log._id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div>
                          <span className="font-mono text-[#78E6A0]">{log.action}</span>
                          <span className="text-[#929B94]"> · {log.details}</span>
                        </div>
                        <span className="font-mono text-[#929B94]">
                          {log.adminEmail} · {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#F5F7F5]">User Management</h3>
                  <p className="text-xs text-[#929B94]">Sensitive health details are excluded from admin views for privacy.</p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name or email..."
                    className="rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-1.5 text-sm text-[#F5F7F5]"
                  />
                  <button
                    type="button"
                    onClick={loadAll}
                    className="px-3 py-1.5 rounded-lg border border-[#26332B] text-xs font-medium text-[#78E6A0]"
                  >
                    Filter
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#26332B] text-xs text-[#929B94]">
                      <th className="py-2 pr-4 font-medium">Name</th>
                      <th className="py-2 pr-4 font-medium">Email</th>
                      <th className="py-2 pr-4 font-medium">Role</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#26332B]">
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td className="py-2.5 pr-4 font-medium text-[#F5F7F5]">{u.fullName}</td>
                        <td className="py-2.5 pr-4 text-xs font-mono text-[#929B94]">{u.email}</td>
                        <td className="py-2.5 pr-4 text-xs capitalize text-[#78E6A0]">{u.role}</td>
                        <td className="py-2.5 pr-4 text-xs capitalize text-[#929B94]">{u.status}</td>
                        <td className="py-2.5 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleToggleRole(u)}
                            className="px-2.5 py-1 rounded border border-[#26332B] text-xs text-[#F5F7F5]"
                          >
                            {u.role === 'admin' ? 'Make User' : 'Make Admin'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleSuspend(u)}
                            className="px-2.5 py-1 rounded border border-[#26332B] text-xs text-amber-300"
                          >
                            {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'exercises' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={handleCreateExercise} className="lg:col-span-4 rounded-xl bg-[#171E19] border border-[#26332B] p-5 space-y-3">
                <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Add Global Exercise</h3>
                <input
                  required
                  placeholder="Exercise name"
                  value={newEx.name}
                  onChange={(e) => setNewEx({ ...newEx, name: e.target.value })}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                />
                <select
                  value={newEx.muscleGroup}
                  onChange={(e) => setNewEx({ ...newEx, muscleGroup: e.target.value })}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                >
                  {['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Glutes', 'Core', 'Full body', 'Cardio'].map((mg) => (
                    <option key={mg} value={mg}>{mg}</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Equipment"
                    value={newEx.equipment}
                    onChange={(e) => setNewEx({ ...newEx, equipment: e.target.value })}
                    className="rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                  />
                  <select
                    value={newEx.difficulty}
                    onChange={(e) => setNewEx({ ...newEx, difficulty: e.target.value })}
                    className="rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Description"
                  value={newEx.description}
                  onChange={(e) => setNewEx({ ...newEx, description: e.target.value })}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                />
                <textarea
                  rows={3}
                  placeholder="Instructions (one step per line)"
                  value={newEx.instructions}
                  onChange={(e) => setNewEx({ ...newEx, instructions: e.target.value })}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                />
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Exercise</span>
                </button>
              </form>

              <div className="lg:col-span-8 rounded-xl bg-[#171E19] border border-[#26332B] p-5">
                <h3 className="font-display text-base font-semibold text-[#F5F7F5] mb-3">
                  Catalog Exercises ({exercises.length})
                </h3>
                <div className="max-h-[520px] overflow-y-auto divide-y divide-[#26332B]">
                  {exercises.map((ex) => (
                    <div key={ex._id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-[#F5F7F5]">{ex.name}</div>
                        <div className="text-xs text-[#929B94]">
                          {ex.muscleGroup} · {ex.equipment} · {ex.difficulty}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteExercise(ex)}
                        className="p-1.5 text-[#929B94] hover:text-rose-400"
                        aria-label="Delete exercise"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'foods' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={handleCreateFood} className="lg:col-span-4 rounded-xl bg-[#171E19] border border-[#26332B] p-5 space-y-3">
                <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Add Verified Food Item</h3>
                <input
                  required
                  placeholder="Food name"
                  value={newFood.name}
                  onChange={(e) => setNewFood({ ...newFood, name: e.target.value })}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Category"
                    value={newFood.category}
                    onChange={(e) => setNewFood({ ...newFood, category: e.target.value })}
                    className="rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                  />
                  <input
                    required
                    placeholder="Serving size"
                    value={newFood.servingSize}
                    onChange={(e) => setNewFood({ ...newFood, servingSize: e.target.value })}
                    className="rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[#929B94]">Calories</label>
                    <input
                      type="number"
                      value={newFood.calories}
                      onChange={(e) => setNewFood({ ...newFood, calories: Number(e.target.value) })}
                      className="mt-1 w-full rounded bg-[#090B0A] border border-[#26332B] px-2.5 py-1.5 font-mono text-[#F5F7F5]"
                    />
                  </div>
                  <div>
                    <label className="text-[#929B94]">Protein (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newFood.protein}
                      onChange={(e) => setNewFood({ ...newFood, protein: Number(e.target.value) })}
                      className="mt-1 w-full rounded bg-[#090B0A] border border-[#26332B] px-2.5 py-1.5 font-mono text-[#F5F7F5]"
                    />
                  </div>
                  <div>
                    <label className="text-[#929B94]">Carbs (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newFood.carbohydrates}
                      onChange={(e) => setNewFood({ ...newFood, carbohydrates: Number(e.target.value) })}
                      className="mt-1 w-full rounded bg-[#090B0A] border border-[#26332B] px-2.5 py-1.5 font-mono text-[#F5F7F5]"
                    />
                  </div>
                  <div>
                    <label className="text-[#929B94]">Fat (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newFood.fat}
                      onChange={(e) => setNewFood({ ...newFood, fat: Number(e.target.value) })}
                      className="mt-1 w-full rounded bg-[#090B0A] border border-[#26332B] px-2.5 py-1.5 font-mono text-[#F5F7F5]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Food Item</span>
                </button>
              </form>

              <div className="lg:col-span-8 rounded-xl bg-[#171E19] border border-[#26332B] p-5">
                <h3 className="font-display text-base font-semibold text-[#F5F7F5] mb-3">
                  Food Database ({foods.length})
                </h3>
                <div className="max-h-[520px] overflow-y-auto divide-y divide-[#26332B]">
                  {foods.map((f) => (
                    <div key={f._id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-[#F5F7F5]">{f.name}</div>
                        <div className="text-xs text-[#929B94] font-mono tabular-nums">
                          {f.servingSize} · {f.calories} kcal · P {f.protein}g · C {f.carbohydrates}g · F {f.fat}g
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteFood(f)}
                        className="p-1.5 text-[#929B94] hover:text-rose-400"
                        aria-label="Delete food"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
