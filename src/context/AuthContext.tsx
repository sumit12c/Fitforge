import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setMemoryAuthToken } from '../lib/api';

export interface FitForgeUser {
  id: string;
  fullName: string;
  email: string;
  dateOfBirth: string;
  role: 'user' | 'admin';
  status?: 'active' | 'suspended';
  onboardingCompleted: boolean;
  onboarding: {
    personal: {
      gender: string;
      heightCm: number;
      currentWeightKg: number;
      activityLevel: string;
      experienceLevel: string;
    };
    health: {
      consentGiven: boolean;
      preferNotToDisclose: boolean;
      conditions: string[];
      injuries: string[];
      mobilityLimitations: string[];
      foodAllergies: string[];
      dietaryRestrictions: string[];
      medications: string;
      exerciseRestrictions: string;
    };
    fitnessGoals: {
      primaryGoal: string;
      startingWeightKg: number;
      targetWeightKg: number;
      targetDate?: string;
      preferredWorkoutDays: string[];
      workoutLocation: 'Home' | 'Gym';
      preferredWorkoutDurationMin: number;
    };
    nutritionPreferences: {
      dietType: string;
      otherDietaryNotes: string;
      allergies: string[];
      mealsPerDay: number;
      preferredMealTimes: string[];
    };
    targets: {
      bmr: number;
      tdee: number;
      calorieTarget: number;
      proteinGrams: number;
      carbsGrams: number;
      fatGrams: number;
      waterTargetMl: number;
      safetyNote: string;
    };
  };
  reminders: {
    dailyWeightCheckIn: boolean;
    reminderTime: string;
    timezone: string;
    frequency: 'daily' | 'every_3_days' | 'weekly';
  };
}

export interface SystemHealth {
  database: {
    configured: boolean;
    connected: boolean;
    error: string | null;
    dbName: string;
  };
  aiCoachConfigured: boolean;
}

interface AuthContextValue {
  user: FitForgeUser | null;
  loading: boolean;
  systemHealth: SystemHealth | null;
  refreshSession: () => Promise<void>;
  setAuthenticatedUser: (user: FitForgeUser, token: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FitForgeUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);

  const checkHealth = useCallback(async () => {
    try {
      const res = await api.get('/health');
      setSystemHealth({
        database: res.data.database,
        aiCoachConfigured: Boolean(res.data.aiCoachConfigured),
      });
    } catch {
      // Ignore transient network errors
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await api.get('/auth/session');
      if (res.data?.success && res.data.user && res.data.token) {
        setMemoryAuthToken(res.data.token);
        setUser(res.data.user);
      } else {
        setMemoryAuthToken(null);
        setUser(null);
      }
    } catch {
      setMemoryAuthToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await checkHealth();
      await refreshSession();
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [checkHealth, refreshSession]);

  const setAuthenticatedUser = useCallback((nextUser: FitForgeUser, token: string) => {
    setMemoryAuthToken(token);
    setUser(nextUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setMemoryAuthToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, systemHealth, refreshSession, setAuthenticatedUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
