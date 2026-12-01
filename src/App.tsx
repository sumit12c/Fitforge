import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const WorkoutsHubPage = lazy(() => import('./pages/WorkoutsHubPage'));
const WorkoutPlansPage = lazy(() => import('./pages/WorkoutPlansPage'));
const ExerciseLibraryPage = lazy(() => import('./pages/ExerciseLibraryPage'));
const ActiveWorkoutSessionPage = lazy(() => import('./pages/ActiveWorkoutSessionPage'));
const NutritionPage = lazy(() => import('./pages/NutritionPage'));
const RecoveryPage = lazy(() => import('./pages/RecoveryPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const BodyMetricsPage = lazy(() => import('./pages/BodyMetricsPage'));
const BmiCalculatorPage = lazy(() => import('./pages/BmiCalculatorPage'));
const PersonalRecordsPage = lazy(() => import('./pages/PersonalRecordsPage'));
const GoalsPage = lazy(() => import('./pages/GoalsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const AiCoachPage = lazy(() => import('./pages/AiCoachPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-[#090B0A] flex items-center justify-center">
      <div className="text-center">
        <div className="font-display text-2xl font-bold text-[#F5F7F5]">
          Fit<span className="text-[#78E6A0]">Forge</span>
        </div>
        <div className="mt-2 text-xs text-[#929B94]">Loading FitForge...</div>
      </div>
    </div>
  );
}

function SuspendedPage({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<LoadingScreen />}>{children}</Suspense>;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) {
    return <Navigate to={user.onboardingCompleted ? '/dashboard' : '/onboarding'} replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Auth Routes */}
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <SuspendedPage>
                    <LoginPage />
                  </SuspendedPage>
                </PublicRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicRoute>
                  <SuspendedPage>
                    <RegisterPage />
                  </SuspendedPage>
                </PublicRoute>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <PublicRoute>
                  <SuspendedPage>
                    <ForgotPasswordPage />
                  </SuspendedPage>
                </PublicRoute>
              }
            />

            {/* Onboarding */}
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <SuspendedPage>
                    <OnboardingPage />
                  </SuspendedPage>
                </ProtectedRoute>
              }
            />

            {/* Main Authenticated Application */}
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/workouts" element={<WorkoutsHubPage />} />
              <Route path="/workouts/plans" element={<WorkoutPlansPage />} />
              <Route path="/workouts/library" element={<ExerciseLibraryPage />} />
              <Route path="/workouts/session" element={<ActiveWorkoutSessionPage />} />
              <Route path="/nutrition" element={<NutritionPage />} />
              <Route path="/recovery" element={<RecoveryPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/body-metrics" element={<BodyMetricsPage />} />
              <Route path="/bmi" element={<BmiCalculatorPage />} />
              <Route path="/records" element={<PersonalRecordsPage />} />
              <Route path="/goals" element={<GoalsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/ai-coach" element={<AiCoachPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />

              {/* Admin Protected Routes */}
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/exercises"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/foods"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
            </Route>

            {/* Default redirect */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
