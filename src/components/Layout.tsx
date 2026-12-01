import React, { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Dumbbell,
  Utensils,
  HeartPulse,
  CalendarDays,
  LineChart,
  Scale,
  Calculator,
  Trophy,
  Target,
  FileText,
  Bot,
  Bell,
  User,
  Settings,
  Shield,
  Menu,
  X,
  LogOut,
  Play,
  Database,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

interface NavGroup {
  label: string;
  items: Array<{ to: string; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/ai-coach', label: 'AI Coach', icon: Bot },
      { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    ],
  },
  {
    label: 'Training',
    items: [
      { to: '/workouts', label: 'Workouts', icon: Dumbbell },
      { to: '/workouts/session', label: 'Active Session', icon: Play },
      { to: '/records', label: 'Personal Records', icon: Trophy },
    ],
  },
  {
    label: 'Nutrition & Recovery',
    items: [
      { to: '/nutrition', label: 'Nutrition', icon: Utensils },
      { to: '/recovery', label: 'Recovery', icon: HeartPulse },
      { to: '/body-metrics', label: 'Body Metrics', icon: Scale },
      { to: '/bmi', label: 'BMI Calculator', icon: Calculator },
    ],
  },
  {
    label: 'Insights & Goals',
    items: [
      { to: '/analytics', label: 'Analytics', icon: LineChart },
      { to: '/goals', label: 'Goals', icon: Target },
      { to: '/reports', label: 'PDF Reports', icon: FileText },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/profile', label: 'Profile', icon: User },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ROUTE_TITLES: Array<{ prefix: string; title: string; section: string }> = [
  { prefix: '/dashboard', title: 'Daily Overview', section: 'Dashboard' },
  { prefix: '/workouts/plans', title: 'Workout Plans', section: 'Training' },
  { prefix: '/workouts/library', title: 'Exercise Library', section: 'Training' },
  { prefix: '/workouts/session', title: 'Active Session', section: 'Training' },
  { prefix: '/workouts', title: 'Workout Hub', section: 'Training' },
  { prefix: '/nutrition', title: 'Nutrition & Meals', section: 'Nutrition' },
  { prefix: '/recovery', title: 'Recovery Tracker', section: 'Recovery' },
  { prefix: '/calendar', title: 'Workout Calendar', section: 'Schedule' },
  { prefix: '/analytics', title: 'Progress Analytics', section: 'Analytics' },
  { prefix: '/body-metrics', title: 'Body Metrics', section: 'Metrics' },
  { prefix: '/bmi', title: 'BMI Calculator', section: 'Metrics' },
  { prefix: '/records', title: 'Personal Records', section: 'Achievements' },
  { prefix: '/goals', title: 'Fitness Goals', section: 'Goals' },
  { prefix: '/reports', title: 'Fitness Reports', section: 'Reports' },
  { prefix: '/ai-coach', title: 'FitForge AI Coach', section: 'Coaching' },
  { prefix: '/notifications', title: 'Notifications', section: 'Alerts' },
  { prefix: '/profile', title: 'Profile', section: 'Account' },
  { prefix: '/settings', title: 'Settings & Privacy', section: 'Account' },
  { prefix: '/admin', title: 'Administration', section: 'Admin' },
];

export default function Layout() {
  const { user, logout, systemHealth } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get('/notifications');
        if (active && typeof res.data?.unreadCount === 'number') {
          setUnreadCount(res.data.unreadCount);
        }
      } catch {
        // Ignore if unauthenticated or DB unavailable
      }
    })();
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const currentMeta =
    ROUTE_TITLES.find((r) => location.pathname.startsWith(r.prefix)) || {
      title: 'FitForge',
      section: 'Workspace',
    };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderSidebarLinks = () => (
    <div className="flex flex-col gap-5 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="px-3">
          <div className="px-3 pb-1.5 text-xs font-medium text-[#929B94] tracking-wide">
            {group.label}
          </div>
          <nav className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/workouts'}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#171E19] text-[#78E6A0] border border-[#26332B]'
                        : 'text-[#929B94] hover:text-[#F5F7F5] hover:bg-[#171E19]/60 border border-transparent'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.to === '/notifications' && unreadCount > 0 && (
                    <span className="text-xs font-mono tabular-nums text-[#78E6A0]">{unreadCount}</span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      ))}

      {user?.role === 'admin' && (
        <div className="px-3 pt-2 border-t border-[#26332B]">
          <div className="px-3 pb-1.5 text-xs font-medium text-[#929B94]">Admin</div>
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#171E19] text-[#78E6A0] border border-[#26332B]'
                  : 'text-[#929B94] hover:text-[#F5F7F5] hover:bg-[#171E19]/60 border border-transparent'
              }`
            }
          >
            <Shield className="w-4 h-4 shrink-0" />
            <span>Admin Console</span>
          </NavLink>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090B0A] text-[#F5F7F5] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#111613] border-r border-[#26332B]">
        <div className="h-16 px-6 flex items-center border-b border-[#26332B]">
          <Link to="/dashboard" className="font-display text-xl font-bold tracking-tight text-[#F5F7F5] whitespace-nowrap">
            Fit<span className="text-[#78E6A0]">Forge</span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">{renderSidebarLinks()}</div>

        <div className="p-4 border-t border-[#26332B] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#F5F7F5] truncate">{user?.fullName}</p>
            <p className="text-xs text-[#929B94] truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="p-2 rounded-lg text-[#929B94] hover:text-[#F5F7F5] hover:bg-[#171E19] transition-colors shrink-0"
            title="Log out"
            aria-label="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-[#111613] border-r border-[#26332B] flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#26332B]">
              <Link to="/dashboard" className="font-display text-xl font-bold text-[#F5F7F5]">
                Fit<span className="text-[#78E6A0]">Forge</span>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg text-[#929B94] hover:text-[#F5F7F5]"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderSidebarLinks()}</div>
            <div className="p-4 border-t border-[#26332B]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#26332B] text-sm font-medium text-[#F5F7F5] hover:bg-[#171E19]"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#090B0A]/95 backdrop-blur border-b border-[#26332B] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#929B94] hover:text-[#F5F7F5] hover:bg-[#171E19]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#929B94]">{currentMeta.section}</span>
              <span className="hidden sm:inline text-[#26332B]" aria-hidden="true">/</span>
              <h1 className="font-display text-base sm:text-lg font-semibold text-[#F5F7F5] truncate">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/workouts/session"
              className="px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Start Workout
            </Link>
          </div>
        </header>

        {/* MongoDB Configuration Alert Banner if DB is not connected */}
        {systemHealth && !systemHealth.database.connected && (
          <div className="bg-[#171E19] border-b border-[#26332B] px-4 sm:px-8 py-3 flex items-center gap-3 text-xs sm:text-sm text-[#F5F7F5]">
            <Database className="w-4 h-4 text-amber-400 shrink-0" />
            <p className="text-[#929B94]">
              <strong className="text-[#F5F7F5]">MongoDB Atlas connection required:</strong>{' '}
              {systemHealth.database.error || 'Set MONGODB_URI in your .env file or AI Studio Secrets to persist workouts, meals, and metrics.'}
            </p>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto pb-24 lg:pb-10">
          <Suspense
            fallback={
              <div className="min-h-[40vh] animate-pulse" role="status" aria-label="Loading page">
                <div className="h-8 w-40 rounded-lg bg-[#171E19]" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Floating AI Coach Launch Button (Desktop & Mobile) */}
      {!location.pathname.startsWith('/ai-coach') && (
        <Link
          to="/ai-coach"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#171E19] border border-[#78E6A0]/40 text-[#F5F7F5] hover:border-[#78E6A0] hover:bg-[#1E2721] shadow-lg transition-all whitespace-nowrap"
          aria-label="Open FitForge AI Coach"
        >
          <img
            src="/src/assets/images/fitforge_coach_emblem_1796038542328.jpg"
            alt="FitForge AI Coach"
            referrerPolicy="no-referrer"
            className="w-6 h-6 rounded-md object-cover bg-[#090B0A]"
          />
          <span className="text-sm font-semibold">AI Coach</span>
        </Link>
      )}
    </div>
  );
}
