import React, { useEffect, useState } from 'react';
import { Search, Plus, X } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

const MUSCLE_GROUPS = [
  'All',
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Glutes',
  'Core',
  'Full body',
  'Cardio',
];

export default function ExerciseLibraryPage() {
  const { showToast } = useToast();
  const [exercises, setExercises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [selected, setSelected] = useState<any | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [newEx, setNewEx] = useState({
    name: '',
    muscleGroup: 'Chest',
    equipment: 'Dumbbells',
    difficulty: 'Beginner',
    description: '',
    instructions: '',
  });

  const loadExercises = async () => {
    setLoading(true);
    try {
      const res = await api.get('/exercises', {
        params: { search, muscleGroup, difficulty, limit: 100 },
      });
      setExercises(res.data.exercises || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not load exercise library.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExercises();
  }, [muscleGroup, difficulty]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadExercises();
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/exercises/custom', {
        ...newEx,
        instructions: newEx.instructions
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      showToast('Custom exercise added to your library.', 'success');
      setShowCreate(false);
      setNewEx({
        name: '',
        muscleGroup: 'Chest',
        equipment: 'Dumbbells',
        difficulty: 'Beginner',
        description: '',
        instructions: '',
      });
      loadExercises();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to add exercise.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 max-w-lg gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#929B94] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exercises, equipment..."
              className="w-full rounded-lg bg-[#111613] border border-[#26332B] pl-9 pr-3.5 py-2 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg border border-[#26332B] bg-[#171E19] hover:border-[#78E6A0] text-sm font-medium"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-3">
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-lg bg-[#111613] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-sm font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Custom Exercise</span>
          </button>
        </div>
      </div>

      {/* Muscle Group Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {MUSCLE_GROUPS.map((mg) => (
          <button
            key={mg}
            type="button"
            onClick={() => setMuscleGroup(mg)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              muscleGroup === mg
                ? 'bg-[#78E6A0] text-[#090B0A] font-semibold'
                : 'bg-[#111613] border border-[#26332B] text-[#929B94] hover:text-[#F5F7F5]'
            }`}
          >
            {mg}
          </button>
        ))}
      </div>

      {/* Exercise Cards Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-[#171E19] border border-[#26332B]" />
          ))}
        </div>
      ) : exercises.length === 0 ? (
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-10 text-center">
          <p className="text-sm text-[#929B94]">No exercises matched your current filters.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {exercises.map((ex) => (
            <button
              key={ex._id}
              type="button"
              onClick={() => setSelected(ex)}
              className="text-left rounded-xl bg-[#171E19] border border-[#26332B] hover:border-[#78E6A0] p-5 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="text-xs text-[#929B94] mb-1.5">
                  <span>{ex.muscleGroup}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{ex.equipment}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{ex.difficulty}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-[#F5F7F5]">{ex.name}</h3>
                <p className="mt-2 text-xs text-[#929B94] line-clamp-2 leading-relaxed">{ex.description}</p>
              </div>
              <span className="mt-4 text-xs font-medium text-[#78E6A0]">View form instructions</span>
            </button>
          ))}
        </div>
      )}

      {/* Exercise Instructions Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#111613] border border-[#26332B] p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#78E6A0]">
                  {selected.muscleGroup} · {selected.equipment} · {selected.difficulty}
                </p>
                <h3 className="font-display text-xl font-bold text-[#F5F7F5] mt-1">{selected.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 text-[#929B94] hover:text-[#F5F7F5]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-3 text-sm text-[#929B94] leading-relaxed">{selected.description}</p>
            {selected.instructions?.length > 0 && (
              <div className="mt-5">
                <h4 className="text-xs font-semibold text-[#F5F7F5] mb-2">Execution Steps</h4>
                <ol className="space-y-2 text-sm text-[#929B94] list-decimal list-inside">
                  {selected.instructions.map((step: string, idx: number) => (
                    <li key={idx} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Custom Exercise Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#111613] border border-[#26332B] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-[#F5F7F5]">Add Custom Exercise</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-[#929B94] hover:text-[#F5F7F5]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCustom} className="space-y-4">
              <div>
                <label className="block text-xs text-[#929B94] mb-1">Exercise Name</label>
                <input
                  required
                  value={newEx.name}
                  onChange={(e) => setNewEx({ ...newEx, name: e.target.value })}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Muscle Group</label>
                  <select
                    value={newEx.muscleGroup}
                    onChange={(e) => setNewEx({ ...newEx, muscleGroup: e.target.value })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-2.5 py-2 text-sm text-[#F5F7F5]"
                  >
                    {MUSCLE_GROUPS.filter((m) => m !== 'All').map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Equipment</label>
                  <input
                    required
                    value={newEx.equipment}
                    onChange={(e) => setNewEx({ ...newEx, equipment: e.target.value })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-2.5 py-2 text-sm text-[#F5F7F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Difficulty</label>
                  <select
                    value={newEx.difficulty}
                    onChange={(e) => setNewEx({ ...newEx, difficulty: e.target.value })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-2.5 py-2 text-sm text-[#F5F7F5]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#929B94] mb-1">Description</label>
                <input
                  value={newEx.description}
                  onChange={(e) => setNewEx({ ...newEx, description: e.target.value })}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#929B94] mb-1">Instructions (one step per line)</label>
                <textarea
                  rows={3}
                  value={newEx.instructions}
                  onChange={(e) => setNewEx({ ...newEx, instructions: e.target.value })}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg border border-[#26332B] text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-sm font-semibold"
                >
                  Save Exercise
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
