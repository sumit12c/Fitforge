import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const COMMON_CONDITIONS = ['Asthma', 'Hypertension', 'Lower Back Sensitivity', 'Knee Joint Pain', 'Diabetes / Blood Sugar'];
const COMMON_ALLERGIES = ['Peanuts', 'Tree Nuts', 'Dairy / Lactose', 'Gluten', 'Soy', 'Eggs', 'Shellfish'];

export default function OnboardingPage() {
  const { user, refreshSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Personal
  const [gender, setGender] = useState(user?.onboarding?.personal?.gender || 'prefer_not_to_say');
  const [heightCm, setHeightCm] = useState(user?.onboarding?.personal?.heightCm || 172);
  const [currentWeightKg, setCurrentWeightKg] = useState(user?.onboarding?.personal?.currentWeightKg || 72);
  const [activityLevel, setActivityLevel] = useState(user?.onboarding?.personal?.activityLevel || 'moderate');
  const [experienceLevel, setExperienceLevel] = useState(user?.onboarding?.personal?.experienceLevel || 'Beginner');

  // Step 2: Health
  const [healthConsentGiven, setHealthConsentGiven] = useState(user?.onboarding?.health?.consentGiven || false);
  const [preferNotToDisclose, setPreferNotToDisclose] = useState(user?.onboarding?.health?.preferNotToDisclose || false);
  const [conditions, setConditions] = useState<string[]>(user?.onboarding?.health?.conditions || []);
  const [customCondition, setCustomCondition] = useState('');
  const [injuries, setInjuries] = useState(user?.onboarding?.health?.injuries?.join(', ') || '');
  const [mobilityLimitations, setMobilityLimitations] = useState(user?.onboarding?.health?.mobilityLimitations?.join(', ') || '');
  const [medications, setMedications] = useState(user?.onboarding?.health?.medications || '');
  const [exerciseRestrictions, setExerciseRestrictions] = useState(user?.onboarding?.health?.exerciseRestrictions || '');

  // Step 3: Fitness Goals
  const [primaryGoal, setPrimaryGoal] = useState(user?.onboarding?.fitnessGoals?.primaryGoal || 'general_fitness');
  const [targetWeightKg, setTargetWeightKg] = useState(user?.onboarding?.fitnessGoals?.targetWeightKg || 70);
  const [targetDate, setTargetDate] = useState(
    user?.onboarding?.fitnessGoals?.targetDate
      ? new Date(user.onboarding.fitnessGoals.targetDate).toISOString().slice(0, 10)
      : ''
  );
  const [preferredWorkoutDays, setPreferredWorkoutDays] = useState<string[]>(
    user?.onboarding?.fitnessGoals?.preferredWorkoutDays?.length
      ? user.onboarding.fitnessGoals.preferredWorkoutDays
      : ['Monday', 'Wednesday', 'Friday']
  );
  const [workoutLocation, setWorkoutLocation] = useState<'Home' | 'Gym'>(
    user?.onboarding?.fitnessGoals?.workoutLocation || 'Gym'
  );
  const [preferredWorkoutDurationMin, setPreferredWorkoutDurationMin] = useState(
    user?.onboarding?.fitnessGoals?.preferredWorkoutDurationMin || 45
  );

  // Step 4: Nutrition Preferences
  const [dietType, setDietType] = useState(user?.onboarding?.nutritionPreferences?.dietType || 'vegetarian');
  const [allergies, setAllergies] = useState<string[]>(user?.onboarding?.nutritionPreferences?.allergies || []);
  const [customAllergy, setCustomAllergy] = useState('');
  const [otherDietaryNotes, setOtherDietaryNotes] = useState(
    user?.onboarding?.nutritionPreferences?.otherDietaryNotes || ''
  );
  const [mealsPerDay, setMealsPerDay] = useState(user?.onboarding?.nutritionPreferences?.mealsPerDay || 4);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const addCustomCondition = () => {
    const val = customCondition.trim();
    if (val && !conditions.includes(val)) {
      setConditions([...conditions, val]);
      setCustomCondition('');
    }
  };

  const addCustomAllergy = () => {
    const val = customAllergy.trim();
    if (val && !allergies.includes(val)) {
      setAllergies([...allergies, val]);
      setCustomAllergy('');
    }
  };

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      await api.post('/user/onboarding', {
        personal: {
          gender,
          heightCm: Number(heightCm),
          currentWeightKg: Number(currentWeightKg),
          activityLevel,
          experienceLevel,
        },
        health: {
          consentGiven: healthConsentGiven,
          preferNotToDisclose,
          conditions: preferNotToDisclose || !healthConsentGiven ? [] : conditions,
          injuries:
            preferNotToDisclose || !healthConsentGiven
              ? []
              : injuries.split(',').map((s) => s.trim()).filter(Boolean),
          mobilityLimitations:
            preferNotToDisclose || !healthConsentGiven
              ? []
              : mobilityLimitations.split(',').map((s) => s.trim()).filter(Boolean),
          foodAllergies: preferNotToDisclose || !healthConsentGiven ? [] : allergies,
          dietaryRestrictions: otherDietaryNotes ? [otherDietaryNotes] : [],
          medications: preferNotToDisclose || !healthConsentGiven ? '' : medications,
          exerciseRestrictions: preferNotToDisclose || !healthConsentGiven ? '' : exerciseRestrictions,
        },
        fitnessGoals: {
          primaryGoal,
          startingWeightKg: Number(currentWeightKg),
          targetWeightKg: Number(targetWeightKg),
          targetDate: targetDate || undefined,
          preferredWorkoutDays,
          workoutLocation,
          preferredWorkoutDurationMin: Number(preferredWorkoutDurationMin),
        },
        nutritionPreferences: {
          dietType,
          otherDietaryNotes,
          allergies,
          mealsPerDay: Number(mealsPerDay),
        },
      });
      await refreshSession();
      showToast('Profile configured and personalized daily targets generated.', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save onboarding details.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = ['Personal Info', 'Health & Consent', 'Fitness Goals', 'Nutrition', 'Review'];

  return (
    <div className="min-h-screen bg-[#090B0A] text-[#F5F7F5] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="font-display text-xl font-bold">
              Fit<span className="text-[#78E6A0]">Forge</span>
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-2">
              Personalize Your Training Profile
            </h1>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#929B94]">
            Step {step} / 5
          </span>
        </div>

        {/* Step Bar */}
        <div className="grid grid-cols-5 gap-2 mb-8">
          {steps.map((label, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStep(num)}
                className={`text-left p-2.5 rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#171E19] border-[#78E6A0] text-[#F5F7F5]'
                    : done
                    ? 'bg-[#111613] border-[#35C878]/50 text-[#78E6A0]'
                    : 'bg-[#111613] border-[#26332B] text-[#929B94]'
                }`}
              >
                <div className="text-[11px] font-mono tabular-nums">0{num}</div>
                <div className="text-xs font-medium truncate mt-0.5">{label}</div>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-[#111613] border border-[#26332B] p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold">Step 1: Personal Baseline</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#929B94] mb-1.5">Gender (Optional)</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                  >
                    <option value="prefer_not_to_say">Prefer not to say</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="non_binary">Non-binary</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#929B94] mb-1.5">Fitness Experience</label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#929B94] mb-1.5">Height (cm)</label>
                  <input
                    type="number"
                    min={100}
                    max={250}
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#929B94] mb-1.5">Current Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={25}
                    max={350}
                    value={currentWeightKg}
                    onChange={(e) => setCurrentWeightKg(Number(e.target.value))}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#929B94] mb-1.5">Daily Activity Level</label>
                <select
                  value={activityLevel}
                  onChange={(e) => setActivityLevel(e.target.value)}
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                >
                  <option value="sedentary">Sedentary (Desk work, minimal daily movement)</option>
                  <option value="light">Lightly Active (1–2 light workouts/week)</option>
                  <option value="moderate">Moderately Active (3–4 structured workouts/week)</option>
                  <option value="active">Very Active (5–6 training sessions/week)</option>
                  <option value="very_active">Athlete / Physical Labor (Daily high output)</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#78E6A0] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-xl font-semibold">Step 2: Voluntary Health Context</h2>
                  <p className="text-xs text-[#929B94] mt-1">
                    Health details are optional, encrypted at rest, hidden from platform administrators, and can be deleted anytime in Settings.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferNotToDisclose}
                    onChange={(e) => {
                      setPreferNotToDisclose(e.target.checked);
                      if (e.target.checked) setHealthConsentGiven(false);
                    }}
                    className="mt-0.5 rounded border-[#26332B] bg-[#090B0A] text-[#78E6A0]"
                  />
                  <span className="text-sm text-[#F5F7F5]">Prefer Not to Disclose health information</span>
                </label>

                {!preferNotToDisclose && (
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={healthConsentGiven}
                      onChange={(e) => setHealthConsentGiven(e.target.checked)}
                      className="mt-0.5 rounded border-[#26332B] bg-[#090B0A] text-[#78E6A0]"
                    />
                    <span className="text-xs text-[#929B94] leading-relaxed">
                      I explicitly consent to FitForge storing my voluntary health, injury, and dietary restriction notes solely to personalize training safety reminders and AI Coach guidance.
                    </span>
                  </label>
                )}
              </div>

              {!preferNotToDisclose && healthConsentGiven && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#929B94] mb-2">
                      Existing Health Conditions (Optional)
                    </label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {COMMON_CONDITIONS.map((cond) => (
                        <button
                          key={cond}
                          type="button"
                          onClick={() => toggleItem(conditions, setConditions, cond)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            conditions.includes(cond)
                              ? 'bg-[#78E6A0]/15 border-[#78E6A0] text-[#78E6A0]'
                              : 'bg-[#090B0A] border-[#26332B] text-[#929B94] hover:text-[#F5F7F5]'
                          }`}
                        >
                          {cond}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customCondition}
                        onChange={(e) => setCustomCondition(e.target.value)}
                        placeholder="Add another condition..."
                        className="flex-1 rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                      />
                      <button
                        type="button"
                        onClick={addCustomCondition}
                        className="px-4 py-2 rounded-lg border border-[#26332B] text-xs font-medium hover:bg-[#171E19]"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#929B94] mb-1.5">
                        Previous Injuries (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={injuries}
                        onChange={(e) => setInjuries(e.target.value)}
                        placeholder="e.g. Right shoulder strain"
                        className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#929B94] mb-1.5">
                        Mobility Limitations
                      </label>
                      <input
                        type="text"
                        value={mobilityLimitations}
                        onChange={(e) => setMobilityLimitations(e.target.value)}
                        placeholder="e.g. Limited ankle dorsiflexion"
                        className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#929B94] mb-1.5">
                        Relevant Medications (Optional)
                      </label>
                      <input
                        type="text"
                        value={medications}
                        onChange={(e) => setMedications(e.target.value)}
                        placeholder="Optional"
                        className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#929B94] mb-1.5">
                        Medical / Exercise Restrictions
                      </label>
                      <input
                        type="text"
                        value={exerciseRestrictions}
                        onChange={(e) => setExerciseRestrictions(e.target.value)}
                        placeholder="e.g. Avoid heavy spinal axial load"
                        className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold">Step 3: Fitness Goals & Training Schedule</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#929B94] mb-1.5">Primary Goal</label>
                  <select
                    value={primaryGoal}
                    onChange={(e) => setPrimaryGoal(e.target.value)}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                  >
                    <option value="weight_loss">Weight Loss</option>
                    <option value="muscle_gain">Muscle Gain</option>
                    <option value="weight_maintenance">Weight Maintenance</option>
                    <option value="general_fitness">General Fitness</option>
                    <option value="strength_endurance">Strength & Endurance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#929B94] mb-1.5">Target Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={25}
                    max={350}
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#929B94] mb-1.5">Target Date (Optional)</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#929B94] mb-1.5">Workout Location & Duration</label>
                  <div className="flex gap-2">
                    <select
                      value={workoutLocation}
                      onChange={(e) => setWorkoutLocation(e.target.value as 'Home' | 'Gym')}
                      className="flex-1 rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2.5 text-sm text-[#F5F7F5]"
                    >
                      <option value="Gym">Gym</option>
                      <option value="Home">Home</option>
                    </select>
                    <input
                      type="number"
                      min={15}
                      max={180}
                      value={preferredWorkoutDurationMin}
                      onChange={(e) => setPreferredWorkoutDurationMin(Number(e.target.value))}
                      className="w-24 rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2.5 text-sm font-mono tabular-nums text-[#F5F7F5]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#929B94] mb-2">Preferred Workout Days</label>
                <div className="flex flex-wrap gap-2">
                  {DAYS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleItem(preferredWorkoutDays, setPreferredWorkoutDays, day)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        preferredWorkoutDays.includes(day)
                          ? 'bg-[#78E6A0]/15 border-[#78E6A0] text-[#78E6A0]'
                          : 'bg-[#090B0A] border-[#26332B] text-[#929B94] hover:text-[#F5F7F5]'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold">Step 4: Nutrition Preferences</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#929B94] mb-1.5">Dietary Pattern</label>
                  <select
                    value={dietType}
                    onChange={(e) => setDietType(e.target.value)}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                  >
                    <option value="vegetarian">Vegetarian</option>
                    <option value="non_vegetarian">Non-Vegetarian</option>
                    <option value="eggetarian">Eggetarian</option>
                    <option value="vegan">Vegan</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#929B94] mb-1.5">Meals Per Day</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={mealsPerDay}
                    onChange={(e) => setMealsPerDay(Number(e.target.value))}
                    className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#929B94] mb-2">Food Allergies & Restrictions</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {COMMON_ALLERGIES.map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => toggleItem(allergies, setAllergies, al)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        allergies.includes(al)
                          ? 'bg-[#78E6A0]/15 border-[#78E6A0] text-[#78E6A0]'
                          : 'bg-[#090B0A] border-[#26332B] text-[#929B94] hover:text-[#F5F7F5]'
                      }`}
                    >
                      {al}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customAllergy}
                    onChange={(e) => setCustomAllergy(e.target.value)}
                    placeholder="Add custom allergy or restriction..."
                    className="flex-1 rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                  />
                  <button
                    type="button"
                    onClick={addCustomAllergy}
                    className="px-4 py-2 rounded-lg border border-[#26332B] text-xs font-medium hover:bg-[#171E19]"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#929B94] mb-1.5">
                  Daily Meal Preferences / Notes
                </label>
                <textarea
                  rows={2}
                  value={otherDietaryNotes}
                  onChange={(e) => setOtherDietaryNotes(e.target.value)}
                  placeholder="e.g. Prefer home-cooked Indian meals, high-protein vegetarian breakfast"
                  className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] focus:outline-none focus:border-[#78E6A0]"
                />
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-semibold">Step 5: Review & Calculate Initial Targets</h2>
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4 space-y-1.5">
                  <div className="text-xs text-[#929B94]">Body & Training Baseline</div>
                  <div className="font-medium text-[#F5F7F5] tabular-nums">
                    {heightCm} cm · {currentWeightKg} kg → Target {targetWeightKg} kg
                  </div>
                  <div className="text-xs text-[#929B94]">
                    {experienceLevel} · {workoutLocation} ({preferredWorkoutDurationMin} min)
                  </div>
                </div>
                <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4 space-y-1.5">
                  <div className="text-xs text-[#929B94]">Goal & Nutrition</div>
                  <div className="font-medium text-[#F5F7F5] capitalize">
                    {primaryGoal.replace('_', ' ')} · {dietType.replace('_', '-')}
                  </div>
                  <div className="text-xs text-[#929B94]">
                    {mealsPerDay} meals/day · {allergies.length ? allergies.join(', ') : 'No allergies listed'}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#090B0A] border border-[#26332B] p-4 text-xs text-[#929B94] leading-relaxed">
                FitForge uses conservative equations (Mifflin-St Jeor with safety calorie floors) to compute initial calorie, protein, carbohydrate, fat, and hydration estimates. These values are informational planning baselines—not medical prescriptions—and you can edit every preference at any time.
              </div>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-[#26332B] flex items-center justify-between">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#26332B] text-sm font-medium text-[#F5F7F5] disabled:opacity-40 hover:bg-[#171E19] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-sm font-semibold transition-colors"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleFinish}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] disabled:opacity-60 text-sm font-semibold transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>{submitting ? 'Saving Profile...' : 'Complete Setup'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
