import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Edit3, ShieldAlert } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProfilePage() {
  const { user, refreshSession } = useAuth();
  const { showToast, confirmDialog } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [dateOfBirth, setDateOfBirth] = useState(
    user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().slice(0, 10) : ''
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/user/profile', { fullName, dateOfBirth });
      await refreshSession();
      showToast('Profile details updated.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update profile.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClearHealthData = async () => {
    const ok = await confirmDialog({
      title: 'Delete Voluntary Health Data?',
      description:
        'This immediately removes all disclosed health conditions, injuries, medications, and exercise restrictions from your account.',
      confirmLabel: 'Delete Health Info',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete('/user/health-data');
      await refreshSession();
      showToast('Sensitive health data cleared.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to clear health data.'), 'error');
    }
  };

  const targets = user?.onboarding?.targets;
  const personal = user?.onboarding?.personal;
  const goals = user?.onboarding?.fitnessGoals;
  const diet = user?.onboarding?.nutritionPreferences;
  const health = user?.onboarding?.health;

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Account Info */}
        <form onSubmit={handleSave} className="lg:col-span-5 rounded-xl bg-[#171E19] border border-[#26332B] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-[#78E6A0]" />
            <h2 className="font-display text-lg font-bold text-[#F5F7F5]">Account Identity</h2>
          </div>

          <div>
            <label className="block text-xs text-[#929B94] mb-1">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#929B94] mb-1">Email</label>
            <input
              disabled
              value={user?.email || ''}
              className="w-full rounded-lg bg-[#090B0A]/60 border border-[#26332B] px-3 py-2 text-sm text-[#929B94]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#929B94] mb-1">Date of Birth</label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-sm font-semibold"
          >
            {saving ? 'Saving...' : 'Update Account'}
          </button>
        </form>

        {/* Calculated Targets & Onboarding Summary */}
        <div className="lg:col-span-7 rounded-xl bg-[#171E19] border border-[#26332B] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F5F7F5]">Fitness & Nutrition Profile</h2>
              <p className="text-xs text-[#929B94] mt-0.5">Edit any onboarding baseline, goal, or dietary preference anytime.</p>
            </div>
            <Link
              to="/onboarding"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#26332B] hover:border-[#78E6A0] text-xs font-semibold text-[#78E6A0]"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Onboarding</span>
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-lg bg-[#111613] border border-[#26332B] p-4 space-y-1">
              <div className="text-xs text-[#929B94]">Physical Baseline</div>
              <div className="font-mono tabular-nums text-[#F5F7F5]">
                {personal?.heightCm} cm · {personal?.currentWeightKg} kg
              </div>
              <div className="text-xs text-[#929B94]">
                {personal?.experienceLevel} · Activity: {personal?.activityLevel?.replace('_', ' ')}
              </div>
            </div>
            <div className="rounded-lg bg-[#111613] border border-[#26332B] p-4 space-y-1">
              <div className="text-xs text-[#929B94]">Training Goal & Diet</div>
              <div className="capitalize text-[#F5F7F5]">
                {goals?.primaryGoal?.replace('_', ' ')} · Target {goals?.targetWeightKg} kg
              </div>
              <div className="text-xs text-[#929B94] capitalize">
                {diet?.dietType?.replace('_', '-')} · {goals?.workoutLocation} ({goals?.preferredWorkoutDurationMin} min)
              </div>
            </div>
          </div>

          {targets && (
            <div className="rounded-lg bg-[#111613] border border-[#26332B] p-4">
              <div className="text-xs text-[#929B94] mb-2">Estimated Daily Targets</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums text-xs">
                <div>
                  <div className="text-[#929B94]">Calories</div>
                  <div className="text-base font-bold text-[#78E6A0]">{targets.calorieTarget} kcal</div>
                </div>
                <div>
                  <div className="text-[#929B94]">Protein</div>
                  <div className="text-base font-bold text-[#F5F7F5]">{targets.proteinGrams} g</div>
                </div>
                <div>
                  <div className="text-[#929B94]">Carbs</div>
                  <div className="text-base font-bold text-[#F5F7F5]">{targets.carbsGrams} g</div>
                </div>
                <div>
                  <div className="text-[#929B94]">Fat</div>
                  <div className="text-base font-bold text-[#F5F7F5]">{targets.fatGrams} g</div>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-[#929B94]">{targets.safetyNote}</p>
            </div>
          )}

          {/* Voluntary Health Privacy Control */}
          <div className="rounded-lg bg-[#090B0A] border border-[#26332B] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[#78E6A0] shrink-0 mt-0.5" />
              <div className="text-xs text-[#929B94]">
                <p className="font-medium text-[#F5F7F5]">Health Information Privacy</p>
                <p className="mt-0.5">
                  {health?.preferNotToDisclose || !health?.consentGiven
                    ? 'No sensitive health conditions disclosed.'
                    : `Conditions/Notes stored with consent (${health.conditions?.length || 0} conditions, ${health.injuries?.length || 0} injuries).`}
                </p>
              </div>
            </div>
            {!health?.preferNotToDisclose && health?.consentGiven && (
              <button
                type="button"
                onClick={handleClearHealthData}
                className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-xs font-medium text-rose-300 hover:bg-rose-950/40 whitespace-nowrap"
              >
                Delete Health Data
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
