import { ApiError, GoogleGenAI, Type } from '@google/genai';
import mongoose from 'mongoose';
import { env } from '../config/env.ts';
import { User } from '../models/User.ts';
import { BodyMetric } from '../models/BodyMetric.ts';
import { WorkoutSession } from '../models/WorkoutSession.ts';
import { WorkoutPlan } from '../models/WorkoutPlan.ts';
import { Meal } from '../models/Meal.ts';
import { RecoveryLog } from '../models/RecoveryLog.ts';
import { PersonalRecord } from '../models/PersonalRecord.ts';
import { Goal } from '../models/Goal.ts';
import { getLocalDateKey } from '../utils/fitnessMath.ts';
import type { ISuggestedAction } from '../models/ChatConversation.ts';

const COACH_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'] as const;
const RETRYABLE_GEMINI_STATUSES = new Set([429, 500, 502, 503, 504]);
const GEMINI_REQUEST_TIMEOUT_MS = 12_000;

function getGeminiClient(): GoogleGenAI | null {
  if (!env.geminiApiKey) return null;
  return new GoogleGenAI({
    apiKey: env.geminiApiKey,
    httpOptions: {
      timeout: GEMINI_REQUEST_TIMEOUT_MS,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function buildAuthenticatedUserContext(userId: mongoose.Types.ObjectId) {
  const user = await User.findById(userId)
    .select('fullName dateOfBirth onboarding reminders')
    .lean();

  if (!user) {
    throw new Error('Authenticated user not found.');
  }

  const tz = user.reminders?.timezone || 'UTC';
  const todayKey = getLocalDateKey(new Date(), tz);
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    recentMetrics,
    recentSessions,
    activePlans,
    recentMeals,
    recentRecovery,
    personalRecords,
    activeGoals,
  ] = await Promise.all([
    BodyMetric.find({ userId }).sort({ date: -1 }).limit(14).lean(),
    WorkoutSession.find({ userId, scheduledDate: { $gte: thirtyDaysAgo } })
      .sort({ scheduledDate: -1 })
      .limit(12)
      .lean(),
    WorkoutPlan.find({ userId, status: 'active' }).limit(6).lean(),
    Meal.find({ userId }).sort({ date: -1 }).limit(20).lean(),
    RecoveryLog.find({ userId }).sort({ date: -1 }).limit(7).lean(),
    PersonalRecord.find({ userId }).sort({ achievedAt: -1 }).limit(10).lean(),
    Goal.find({ userId, status: 'active' }).limit(8).lean(),
  ]);

  // Aggregate daily nutrition totals for recent days
  const nutritionByDay: Record<string, { calories: number; protein: number; carbs: number; fat: number; waterMl: number; meals: string[] }> = {};
  for (const meal of recentMeals) {
    if (!nutritionByDay[meal.dateKey]) {
      nutritionByDay[meal.dateKey] = { calories: 0, protein: 0, carbs: 0, fat: 0, waterMl: 0, meals: [] };
    }
    nutritionByDay[meal.dateKey].calories += meal.totals?.calories || 0;
    nutritionByDay[meal.dateKey].protein += meal.totals?.protein || 0;
    nutritionByDay[meal.dateKey].carbs += meal.totals?.carbohydrates || 0;
    nutritionByDay[meal.dateKey].fat += meal.totals?.fat || 0;
    nutritionByDay[meal.dateKey].waterMl += meal.waterMl || 0;
    nutritionByDay[meal.dateKey].meals.push(
      `${meal.mealType}: ${(meal.items || []).map((i: any) => `${i.name} (${i.quantity}x)`).join(', ')}`
    );
  }

  // Respect user's health privacy preferences
  const healthConsent = Boolean(user.onboarding?.health?.consentGiven) && !user.onboarding?.health?.preferNotToDisclose;

  return {
    todayLocalDate: todayKey,
    timezone: tz,
    profile: {
      name: user.fullName,
      experienceLevel: user.onboarding?.personal?.experienceLevel,
      activityLevel: user.onboarding?.personal?.activityLevel,
      heightCm: user.onboarding?.personal?.heightCm,
      currentWeightKg: recentMetrics[0]?.weightKg ?? user.onboarding?.personal?.currentWeightKg,
      primaryGoal: user.onboarding?.fitnessGoals?.primaryGoal,
      startingWeightKg: user.onboarding?.fitnessGoals?.startingWeightKg,
      targetWeightKg: user.onboarding?.fitnessGoals?.targetWeightKg,
      targetDate: user.onboarding?.fitnessGoals?.targetDate,
      workoutLocation: user.onboarding?.fitnessGoals?.workoutLocation,
      preferredWorkoutDurationMin: user.onboarding?.fitnessGoals?.preferredWorkoutDurationMin,
      dietType: user.onboarding?.nutritionPreferences?.dietType,
      allergies: user.onboarding?.nutritionPreferences?.allergies || [],
      dailyTargets: user.onboarding?.targets,
    },
    voluntaryHealthConstraints: healthConsent
      ? {
          conditions: user.onboarding?.health?.conditions || [],
          injuries: user.onboarding?.health?.injuries || [],
          mobilityLimitations: user.onboarding?.health?.mobilityLimitations || [],
          foodAllergies: user.onboarding?.health?.foodAllergies || [],
          dietaryRestrictions: user.onboarding?.health?.dietaryRestrictions || [],
          exerciseRestrictions: user.onboarding?.health?.exerciseRestrictions || '',
        }
      : 'User opted not to share medical/health constraints.',
    bodyMetricsHistory: recentMetrics.map((m) => ({
      date: m.dateKey,
      weightKg: m.weightKg,
      bmi: m.bmi,
      waistCm: m.waistCm,
    })),
    activeWorkoutPlans: activePlans.map((p: any) => ({
      id: p._id.toString(),
      name: p.name,
      splitType: p.splitType,
      location: p.workoutLocation,
      scheduledDays: p.scheduledDays,
      exercises: (p.exercises || []).map((e: any) => `${e.exerciseName} (${e.targetSets}x${e.targetReps} @ ${e.targetWeightKg}kg)`),
    })),
    recentWorkoutSessions: recentSessions.map((s: any) => ({
      date: s.dateKey,
      planName: s.planName,
      status: s.status,
      durationMinutes: s.durationMinutes,
      exercises: (s.exercises || []).map((ex: any) => ({
        name: ex.exerciseName,
        completedSets: (ex.sets || []).filter((st: any) => st.completed).length,
        topWeightKg: Math.max(0, ...(ex.sets || []).filter((st: any) => st.completed).map((st: any) => st.actualWeightKg)),
        totalReps: (ex.sets || []).filter((st: any) => st.completed).reduce((acc: number, st: any) => acc + st.actualReps, 0),
      })),
    })),
    dailyNutritionSummary: nutritionByDay,
    recentRecoveryLogs: recentRecovery.map((r) => ({
      date: r.dateKey,
      sleepHours: r.sleepDurationHours,
      sleepQuality: r.sleepQuality,
      soreness: r.muscleSoreness,
      fatigue: r.fatigue,
      guidanceLevel: r.guidanceLevel,
    })),
    personalRecords: personalRecords.map((pr) => ({
      exercise: pr.exerciseName,
      maxWeightKg: pr.maxWeightKg,
      maxReps: pr.maxReps,
    })),
    activeGoals: activeGoals.map((g) => ({
      id: g._id.toString(),
      title: g.title,
      category: g.category,
      currentValue: g.currentValue,
      targetValue: g.targetValue,
      unit: g.unit,
    })),
  };
}

export interface CoachResponseResult {
  reply: string;
  suggestedAction?: ISuggestedAction;
}

export async function generatePersonalizedCoachReply(params: {
  userId: mongoose.Types.ObjectId;
  userMessage: string;
  recentHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<CoachResponseResult> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server. Add your Gemini API key in environment settings to use FitForge AI Coach.');
  }

  const userContext = await buildAuthenticatedUserContext(params.userId);

  const systemInstruction = `You are FitForge AI Coach, a data-grounded personal fitness, nutrition, and recovery advisor.
Strict Rules:
1. Base every insight strictly on the authenticated user's real MongoDB records provided in USER_CONTEXT below. Never invent workouts, meals, weights, or statistics.
2. If data needed to answer a question is missing or empty (e.g., no meals logged yesterday, no weight logs this week), state clearly what is missing and guide the user on what to log.
3. Explain WHY you recommend something, citing their actual numbers (weight trend, calorie/protein intake vs target, sleep hours, soreness, recent workouts).
4. Respect all disclosed food allergies, dietary preferences, injuries, and exercise restrictions.
5. Never diagnose medical conditions, prescribe medication, or recommend unsafe rapid weight loss (never below safe calorie floors). Recommend consulting a qualified healthcare professional when pain, injury, or medical questions arise.
6. Never claim to have modified the user's database records. If a concrete adjustment would help (e.g., scheduling a rest day, adjusting daily calorie/protein targets, creating a workout plan, updating a goal), you may include an optional "suggestedAction" object for the user to review and explicitly confirm in the UI.
7. Keep responses crisp, structured, practical, and encouraging without hype.`;

  const historyText = params.recentHistory
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.content}`)
    .join('\n');

  const prompt = `USER_CONTEXT (Authentic Database Snapshot):
${JSON.stringify(userContext, null, 2)}

CONVERSATION_HISTORY:
${historyText || 'No prior messages in this thread.'}

LATEST_USER_MESSAGE:
${params.userMessage}`;

  const config = {
    systemInstruction,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        reply: {
          type: Type.STRING,
          description: 'Clear, personalized coaching response grounded in USER_CONTEXT.',
        },
        hasSuggestedAction: {
          type: Type.BOOLEAN,
          description: 'True only if proposing an actionable change the user should confirm.',
        },
        suggestedActionType: {
          type: Type.STRING,
          description: 'One of: workout_plan, meal_adjustment, rest_day, nutrition_target, goal_adjustment',
        },
        suggestedActionTitle: {
          type: Type.STRING,
          description: 'Short button-friendly title of the proposed action.',
        },
        suggestedActionSummary: {
          type: Type.STRING,
          description: '1-sentence explanation of what will be saved if the user confirms.',
        },
        calorieTarget: { type: Type.NUMBER, description: 'Optional updated daily calorie target if nutrition_target.' },
        proteinGrams: { type: Type.NUMBER, description: 'Optional updated daily protein grams if nutrition_target.' },
        planName: { type: Type.STRING, description: 'Optional workout plan name if workout_plan.' },
        splitType: { type: Type.STRING, description: 'Optional split type if workout_plan.' },
        restDateKey: { type: Type.STRING, description: 'Optional YYYY-MM-DD if rest_day.' },
        goalTitle: { type: Type.STRING, description: 'Optional goal title if goal_adjustment.' },
        goalTargetValue: { type: Type.NUMBER, description: 'Optional numeric target if goal_adjustment.' },
        goalUnit: { type: Type.STRING, description: 'Optional unit if goal_adjustment.' },
      },
      required: ['reply', 'hasSuggestedAction'],
    },
  };

  let response: Awaited<ReturnType<typeof ai.models.generateContent>> | undefined;
  for (let index = 0; index < COACH_MODELS.length; index++) {
    try {
      response = await ai.models.generateContent({
        model: COACH_MODELS[index],
        contents: prompt,
        config,
      });
      break;
    } catch (error) {
      const retryableApiError = error instanceof ApiError && RETRYABLE_GEMINI_STATUSES.has(error.status);
      const retryableConnectionError =
        error instanceof Error && ['APIConnectionError', 'APIConnectionTimeoutError'].includes(error.name);
      if ((!retryableApiError && !retryableConnectionError) || index === COACH_MODELS.length - 1) {
        throw error;
      }
      console.warn(
        `[FitForge AI] ${COACH_MODELS[index]} failed (${error instanceof ApiError ? error.status : error.name}); trying ${COACH_MODELS[index + 1]}.`
      );
    }
  }

  if (!response) {
    throw new Error('Gemini models are temporarily unavailable. Please try again later.');
  }

  const rawText = (response.text || '').trim();
  if (!rawText) {
    throw new Error('Empty response received from AI Coach service.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { reply: rawText };
  }

  const reply = typeof parsed.reply === 'string' && parsed.reply ? parsed.reply : rawText;
  let suggestedAction: ISuggestedAction | undefined;

  const validTypes = ['workout_plan', 'meal_adjustment', 'rest_day', 'nutrition_target', 'goal_adjustment'];
  if (
    parsed.hasSuggestedAction === true &&
    typeof parsed.suggestedActionType === 'string' &&
    validTypes.includes(parsed.suggestedActionType) &&
    typeof parsed.suggestedActionTitle === 'string' &&
    typeof parsed.suggestedActionSummary === 'string'
  ) {
    suggestedAction = {
      type: parsed.suggestedActionType as ISuggestedAction['type'],
      title: parsed.suggestedActionTitle,
      summary: parsed.suggestedActionSummary,
      payload: {
        calorieTarget: parsed.calorieTarget,
        proteinGrams: parsed.proteinGrams,
        planName: parsed.planName,
        splitType: parsed.splitType,
        restDateKey: parsed.restDateKey || userContext.todayLocalDate,
        goalTitle: parsed.goalTitle,
        goalTargetValue: parsed.goalTargetValue,
        goalUnit: parsed.goalUnit,
      },
    };
  }

  return { reply, suggestedAction };
}
