import React, { useEffect, useState } from 'react';
import { Search, Plus, Trash2, Droplets, X } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

const MEAL_TYPES = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snacks', label: 'Snacks' },
] as const;

export default function NutritionPage() {
  const { showToast, confirmDialog } = useToast();

  const [dateKey, setDateKey] = useState(new Date().toISOString().slice(0, 10));
  const [meals, setMeals] = useState<any[]>([]);
  const [dailyTotals, setDailyTotals] = useState({
    calories: 0,
    protein: 0,
    carbohydrates: 0,
    fat: 0,
    fiber: 0,
    waterMl: 0,
  });
  const [targets, setTargets] = useState({
    calorieTarget: 2200,
    proteinGrams: 120,
    carbsGrams: 250,
    fatGrams: 65,
    waterTargetMl: 2500,
  });

  const [foods, setFoods] = useState<any[]>([]);
  const [foodSearch, setFoodSearch] = useState('');
  const [selectedMealType, setSelectedMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snacks'>('breakfast');
  const [stagedItems, setStagedItems] = useState<any[]>([]);
  const [showCustomFoodModal, setShowCustomFoodModal] = useState(false);

  const [customFood, setCustomFood] = useState({
    name: '',
    category: 'Custom',
    servingSize: '1 serving',
    calories: 150,
    protein: 5,
    carbohydrates: 20,
    fat: 5,
    fiber: 2,
  });

  const loadMeals = async () => {
    try {
      const res = await api.get('/nutrition/meals', { params: { dateKey } });
      setMeals(res.data.meals || []);
      if (res.data.dailyTotals) setDailyTotals(res.data.dailyTotals);
      if (res.data.targets) setTargets(res.data.targets);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load daily nutrition.'), 'error');
    }
  };

  const loadFoods = async (query = '') => {
    try {
      const res = await api.get('/nutrition/foods', { params: { search: query } });
      setFoods(res.data.foods || []);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    loadMeals();
  }, [dateKey]);

  useEffect(() => {
    loadFoods();
  }, []);

  const addFoodToStaged = (food: any) => {
    setStagedItems((prev) => [
      ...prev,
      {
        foodItemId: food._id,
        name: food.name,
        servingSize: food.servingSize,
        quantity: 1,
        calories: food.calories,
        protein: food.protein,
        carbohydrates: food.carbohydrates,
        fat: food.fat,
        fiber: food.fiber || 0,
        isVerified: Boolean(food.isVerified),
      },
    ]);
  };

  const handleSaveMeal = async () => {
    if (stagedItems.length === 0) {
      showToast('Select at least one food item first.', 'error');
      return;
    }
    try {
      await api.post('/nutrition/meals', {
        dateKey,
        mealType: selectedMealType,
        items: stagedItems,
      });
      showToast(`Logged ${selectedMealType} entry.`, 'success');
      setStagedItems([]);
      loadMeals();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save meal.'), 'error');
    }
  };

  const handleDeleteMeal = async (id: string) => {
    const ok = await confirmDialog({
      title: 'Delete Meal Log?',
      description: 'This removes the logged meal and subtracts its macros from today.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/nutrition/meals/${id}`);
      showToast('Meal deleted.', 'success');
      loadMeals();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete meal.'), 'error');
    }
  };

  const handleCreateCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/nutrition/foods', customFood);
      showToast('Custom food saved (marked as approximate user entry).', 'success');
      setShowCustomFoodModal(false);
      addFoodToStaged(res.data.food);
      loadFoods(foodSearch);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to create custom food.'), 'error');
    }
  };

  const handleAddWater = async (ml: number) => {
    try {
      await api.post('/nutrition/water', { dateKey, waterMl: ml });
      showToast(`Added ${ml} ml water.`, 'success');
      loadMeals();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to log water.'), 'error');
    }
  };

  const pct = (val: number, target: number) => Math.min(100, Math.round((val / Math.max(1, target)) * 100));

  return (
    <div className="space-y-6">
      {/* Top Bar: Date + Water Quick Log */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={dateKey}
            onChange={(e) => setDateKey(e.target.value)}
            className="rounded-lg bg-[#111613] border border-[#26332B] px-3.5 py-2 text-sm font-mono text-[#F5F7F5]"
          />
          <span className="text-xs text-[#929B94]">
            Remaining: <strong className="font-mono text-[#78E6A0]">{Math.max(0, targets.calorieTarget - dailyTotals.calories)} kcal</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleAddWater(250)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#26332B] bg-[#171E19] hover:border-[#78E6A0] text-xs font-medium text-[#F5F7F5]"
          >
            <Droplets className="w-3.5 h-3.5 text-[#78E6A0]" />
            <span>+250ml Water</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCustomFoodModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Custom Food</span>
          </button>
        </div>
      </div>

      {/* Macro Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Calories', val: `${dailyTotals.calories}`, target: `${targets.calorieTarget} kcal`, p: pct(dailyTotals.calories, targets.calorieTarget) },
          { label: 'Protein', val: `${dailyTotals.protein}g`, target: `${targets.proteinGrams}g`, p: pct(dailyTotals.protein, targets.proteinGrams) },
          { label: 'Carbs', val: `${dailyTotals.carbohydrates}g`, target: `${targets.carbsGrams}g`, p: pct(dailyTotals.carbohydrates, targets.carbsGrams) },
          { label: 'Fat', val: `${dailyTotals.fat}g`, target: `${targets.fatGrams}g`, p: pct(dailyTotals.fat, targets.fatGrams) },
          { label: 'Water', val: `${(dailyTotals.waterMl / 1000).toFixed(2)}L`, target: `${(targets.waterTargetMl / 1000).toFixed(1)}L`, p: pct(dailyTotals.waterMl, targets.waterTargetMl) },
        ].map((card) => (
          <div key={card.label} className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
            <div className="text-xs text-[#929B94]">{card.label}</div>
            <div className="mt-1.5 font-display text-lg font-bold tabular-nums text-[#F5F7F5]">{card.val}</div>
            <div className="text-[11px] font-mono tabular-nums text-[#929B94]">Target {card.target}</div>
            <div className="mt-2.5 h-1.5 rounded-full bg-[#090B0A] overflow-hidden">
              <div className="h-full bg-[#78E6A0]" style={{ width: `${card.p}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Food Database Search & Meal Builder */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Log Food & Meals</h3>
              <select
                value={selectedMealType}
                onChange={(e) => setSelectedMealType(e.target.value as any)}
                className="rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-1.5 text-xs font-medium text-[#78E6A0]"
              >
                {MEAL_TYPES.map((mt) => (
                  <option key={mt.key} value={mt.key}>{mt.label}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#929B94] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={foodSearch}
                  onChange={(e) => {
                    setFoodSearch(e.target.value);
                    loadFoods(e.target.value);
                  }}
                  placeholder="Search roti, dal, paneer, eggs, chicken, oats..."
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] pl-9 pr-3 py-2 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                />
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto divide-y divide-[#26332B] border border-[#26332B] rounded-lg bg-[#111613]">
              {foods.map((f) => (
                <div key={f._id} className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#F5F7F5] truncate">{f.name}</div>
                    <div className="text-xs text-[#929B94] font-mono tabular-nums">
                      {f.servingSize} · {f.calories} kcal · P {f.protein}g · C {f.carbohydrates}g · F {f.fat}g
                      {' · '}
                      <span className={f.isVerified ? 'text-[#78E6A0]' : 'text-amber-300'}>
                        {f.isVerified ? 'Verified' : 'Custom Approx.'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addFoodToStaged(f)}
                    className="px-2.5 py-1.5 rounded-md border border-[#26332B] hover:border-[#78E6A0] text-xs font-medium text-[#78E6A0] shrink-0"
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>

            {/* Staged Items */}
            {stagedItems.length > 0 && (
              <div className="rounded-lg bg-[#090B0A] border border-[#26332B] p-3.5 space-y-2.5">
                <div className="text-xs font-semibold text-[#F5F7F5]">
                  Items for {selectedMealType} ({stagedItems.length})
                </div>
                {stagedItems.map((it, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#F5F7F5] truncate flex-1">{it.name}</span>
                    <input
                      type="number"
                      step="0.5"
                      min={0.5}
                      max={20}
                      value={it.quantity}
                      onChange={(e) => {
                        const next = [...stagedItems];
                        next[idx] = { ...it, quantity: Number(e.target.value) || 1 };
                        setStagedItems(next);
                      }}
                      className="w-16 rounded bg-[#111613] border border-[#26332B] px-2 py-1 font-mono text-[#F5F7F5]"
                    />
                    <span className="font-mono text-[#929B94] w-16 text-right">
                      {Math.round(it.calories * it.quantity)} kcal
                    </span>
                    <button
                      type="button"
                      onClick={() => setStagedItems(stagedItems.filter((_, i) => i !== idx))}
                      className="text-rose-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleSaveMeal}
                  className="w-full py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-xs font-semibold"
                >
                  Save {selectedMealType.charAt(0).toUpperCase() + selectedMealType.slice(1)} Log
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Logged Meals for Selected Date */}
        <div className="lg:col-span-6 space-y-4">
          {MEAL_TYPES.map((mt) => {
            const matching = meals.filter((m) => m.mealType === mt.key);
            return (
              <div key={mt.key} className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-display text-sm font-semibold text-[#F5F7F5]">{mt.label}</h4>
                  <span className="font-mono text-xs tabular-nums text-[#78E6A0]">
                    {matching.reduce((s, m) => s + (m.totals?.calories || 0), 0)} kcal
                  </span>
                </div>
                {matching.length === 0 ? (
                  <p className="text-xs text-[#929B94]">Nothing logged for {mt.label.toLowerCase()} yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {matching.map((m) => (
                      <div key={m._id} className="rounded-lg bg-[#111613] border border-[#26332B] p-3">
                        <div className="flex items-center justify-between text-xs text-[#929B94] mb-1.5">
                          <span className="font-mono tabular-nums">
                            {m.totals?.calories} kcal · P {m.totals?.protein}g · C {m.totals?.carbohydrates}g · F {m.totals?.fat}g
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteMeal(m._id)}
                            className="text-[#929B94] hover:text-rose-400"
                            aria-label="Delete meal"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="space-y-1 text-xs text-[#F5F7F5]">
                          {m.items.map((item: any, idx: number) => (
                            <div key={idx} className="flex justify-between">
                              <span>
                                {item.name} ({item.quantity} × {item.servingSize})
                              </span>
                              <span className="font-mono tabular-nums text-[#929B94]">
                                {Math.round(item.calories * item.quantity)} kcal
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Food Modal */}
      {showCustomFoodModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#111613] border border-[#26332B] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-[#F5F7F5]">Add Custom Food</h3>
              <button type="button" onClick={() => setShowCustomFoodModal(false)} className="text-[#929B94]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCustomFood} className="space-y-3">
              <div>
                <label className="block text-xs text-[#929B94] mb-1">Food Name</label>
                <input
                  required
                  value={customFood.name}
                  onChange={(e) => setCustomFood({ ...customFood, name: e.target.value })}
                  placeholder="e.g. Homemade Besan Chilla"
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Serving Size</label>
                  <input
                    required
                    value={customFood.servingSize}
                    onChange={(e) => setCustomFood({ ...customFood, servingSize: e.target.value })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={customFood.calories}
                    onChange={(e) => setCustomFood({ ...customFood, calories: Number(e.target.value) })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm font-mono text-[#F5F7F5]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Protein (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={customFood.protein}
                    onChange={(e) => setCustomFood({ ...customFood, protein: Number(e.target.value) })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-2.5 py-2 text-sm font-mono text-[#F5F7F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={customFood.carbohydrates}
                    onChange={(e) => setCustomFood({ ...customFood, carbohydrates: Number(e.target.value) })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-2.5 py-2 text-sm font-mono text-[#F5F7F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#929B94] mb-1">Fat (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={customFood.fat}
                    onChange={(e) => setCustomFood({ ...customFood, fat: Number(e.target.value) })}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-2.5 py-2 text-sm font-mono text-[#F5F7F5]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCustomFoodModal(false)} className="px-4 py-2 rounded-lg border border-[#26332B] text-sm">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-sm font-semibold">
                  Save Custom Food
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
