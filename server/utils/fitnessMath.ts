export interface NutritionEstimateInput {
  age: number;
  gender?: string;
  heightCm: number;
  weightKg: number;
  activityLevel: string;
  goalType: string;
  targetWeightKg?: number;
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  calorieTarget: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  waterTargetMl: number;
  safetyNote: string;
}

export function calculateAgeFromDob(dob: Date | string): number {
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(16, Math.min(100, age));
}

export function calculateBmi(weightKg: number, heightCm: number): { bmi: number; category: string; note: string } {
  const heightM = heightCm / 100;
  if (!heightM || heightM <= 0 || !weightKg || weightKg <= 0) {
    return { bmi: 0, category: 'Unknown', note: 'Enter valid weight and height.' };
  }
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
  let category = 'Normal weight';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal weight';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obesity';

  return {
    bmi,
    category,
    note: 'BMI is a general screening indicator and does not directly measure body composition, muscle mass, or health status.',
  };
}

export function calculateConservativeTargets(input: NutritionEstimateInput): NutritionTargets {
  const weight = Math.max(35, Math.min(250, input.weightKg || 70));
  const height = Math.max(120, Math.min(230, input.heightCm || 170));
  const age = Math.max(16, Math.min(95, input.age || 28));

  // Mifflin-St Jeor equation (neutral midpoint when gender not disclosed)
  const genderOffset =
    input.gender === 'male' ? 5 : input.gender === 'female' ? -161 : -78;
  const bmr = Math.round(10 * weight + 6.25 * height - 5 * age + genderOffset);

  const activityMultipliers: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.85,
  };
  const multiplier = activityMultipliers[input.activityLevel] || 1.45;
  const tdee = Math.round(bmr * multiplier);

  // Conservative adjustment with strict safety floors
  let rawCalorieTarget = tdee;
  let safetyNote = 'Estimated maintenance target based on Mifflin-St Jeor formula. This is an educational estimate, not medical advice.';

  if (input.goalType === 'weight_loss') {
    rawCalorieTarget = tdee - 400; // Conservative ~0.35-0.45 kg/week pace
    const floor = input.gender === 'male' ? 1500 : 1250;
    if (rawCalorieTarget < floor) {
      rawCalorieTarget = floor;
      safetyNote = 'Adjusted to a conservative minimum calorie floor for nutritional adequacy. Consult a qualified professional for personalized medical guidance.';
    } else {
      safetyNote = 'Conservative ~400 kcal daily deficit estimate for sustainable fat loss. Not a medical prescription.';
    }
  } else if (input.goalType === 'muscle_gain') {
    rawCalorieTarget = tdee + 250;
    safetyNote = 'Moderate +250 kcal lean surplus estimate to support resistance training recovery.';
  } else if (input.goalType === 'strength_endurance') {
    rawCalorieTarget = tdee + 150;
    safetyNote = 'Slight +150 kcal performance fueling estimate for strength and endurance volume.';
  }

  const calorieTarget = Math.round(rawCalorieTarget);
  const proteinPerKg =
    input.goalType === 'muscle_gain' || input.goalType === 'strength_endurance' ? 1.8 : 1.6;
  const proteinGrams = Math.round(Math.min(220, Math.max(60, weight * proteinPerKg)));
  const fatCalories = Math.round(calorieTarget * 0.27);
  const fatGrams = Math.round(fatCalories / 9);
  const remainingCalories = Math.max(200, calorieTarget - proteinGrams * 4 - fatGrams * 9);
  const carbsGrams = Math.round(remainingCalories / 4);
  const waterTargetMl = Math.round(Math.min(4500, Math.max(2000, weight * 35)));

  return {
    bmr,
    tdee,
    calorieTarget,
    proteinGrams,
    carbsGrams,
    fatGrams,
    waterTargetMl,
    safetyNote,
  };
}

export function generateRecoveryGuidance(params: {
  sleepDurationHours: number;
  sleepQuality: number;
  muscleSoreness: number;
  fatigue: number;
}): { level: 'optimal' | 'moderate' | 'caution'; summary: string } {
  const { sleepDurationHours, sleepQuality, muscleSoreness, fatigue } = params;

  if (muscleSoreness >= 8 || fatigue >= 8 || sleepDurationHours < 5.5) {
    return {
      level: 'caution',
      summary:
        'High fatigue, elevated soreness, or short sleep recorded. Consider substituting today with light mobility, walking, or a full rest day, and prioritize hydration and sleep.',
    };
  }

  if (sleepDurationHours < 6.5 || sleepQuality <= 4 || muscleSoreness >= 6 || fatigue >= 6) {
    return {
      level: 'moderate',
      summary:
        'Moderate recovery strain noted. Consider trimming 1–2 working sets or lowering RPE slightly today while keeping technique crisp.',
    };
  }

  return {
    level: 'optimal',
    summary:
      'Sleep and readiness metrics look steady. Proceed with your planned training session as scheduled if you feel physically ready.',
  };
}

export function getLocalDateKey(date: Date = new Date(), timeZone = 'UTC'): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
