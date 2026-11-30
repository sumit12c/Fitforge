import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Lock, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const TIMEZONES = [
  'UTC',
  'Asia/Kolkata',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Singapore',
  'Australia/Sydney',
];

export default function SettingsPage() {
  const { user, refreshSession, logout } = useAuth();
  const { showToast, confirmDialog } = useToast();
  const navigate = useNavigate();

  const [dailyWeightCheckIn, setDailyWeightCheckIn] = useState(
    user?.reminders?.dailyWeightCheckIn ?? true
  );
  const [reminderTime, setReminderTime] = useState(user?.reminders?.reminderTime || '08:00');
  const [timezone, setTimezone] = useState(
    user?.reminders?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  );
  const [frequency, setFrequency] = useState(user?.reminders?.frequency || 'daily');
  const [savingReminders, setSavingReminders] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const handleSaveReminders = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingReminders(true);
    try {
      await api.put('/user/reminders', {
        dailyWeightCheckIn,
        reminderTime,
        timezone,
        frequency,
      });
      await refreshSession();
      showToast('Check-in reminder preferences saved.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save reminder preferences.'), 'error');
    } finally {
      setSavingReminders(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      showToast('Password updated successfully.', 'success');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not change password.'), 'error');
    } finally {
      setChangingPw(false);
    }
  };

  const handleDeleteAccount = async () => {
    const ok = await confirmDialog({
      title: 'Permanently Delete FitForge Account?',
      description:
        'This action cannot be undone. Every workout session, nutrition log, recovery check-in, body metric, personal record, and AI conversation will be erased permanently.',
      confirmLabel: 'Delete Everything',
      destructive: true,
    });
    if (!ok) return;

    try {
      await api.delete('/auth/account');
      await logout();
      showToast('Account and personal data deleted permanently.', 'info');
      navigate('/register');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete account.'), 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Automated Daily Check-in Reminders */}
      <form onSubmit={handleSaveReminders} className="rounded-xl bg-[#171E19] border border-[#26332B] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Bell className="w-5 h-5 text-[#78E6A0]" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#F5F7F5]">Daily Weight Check-In Reminders</h2>
            <p className="text-xs text-[#929B94]">
              Creates at most one gentle in-app reminder per day if no weight entry is logged after your chosen time.
            </p>
          </div>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={dailyWeightCheckIn}
            onChange={(e) => setDailyWeightCheckIn(e.target.checked)}
            className="rounded border-[#26332B] bg-[#090B0A] text-[#78E6A0]"
          />
          <span className="text-sm text-[#F5F7F5]">Enable automated weight check-in reminders</span>
        </label>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#929B94] mb-1">Reminder Time</label>
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm font-mono text-[#F5F7F5]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#929B94] mb-1">Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
            >
              {!TIMEZONES.includes(timezone) && <option value={timezone}>{timezone}</option>}
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#929B94] mb-1">Frequency</label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as any)}
              className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
            >
              <option value="daily">Daily</option>
              <option value="every_3_days">Every 3 days</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={savingReminders}
          className="px-5 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] text-sm font-semibold"
        >
          {savingReminders ? 'Saving...' : 'Save Reminder Settings'}
        </button>
      </form>

      {/* Security: Password Change */}
      <form onSubmit={handleChangePassword} className="rounded-xl bg-[#171E19] border border-[#26332B] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Lock className="w-5 h-5 text-[#78E6A0]" />
          <h2 className="font-display text-lg font-bold text-[#F5F7F5]">Change Password</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#929B94] mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#929B94] mb-1">New Password (8+ chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-sm text-[#F5F7F5]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={changingPw}
          className="px-5 py-2 rounded-lg border border-[#26332B] hover:border-[#78E6A0] text-sm font-semibold text-[#F5F7F5]"
        >
          {changingPw ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      {/* Account Deletion */}
      <div className="rounded-xl bg-[#111613] border border-rose-500/35 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-rose-300">Delete Account & All Personal Data</h2>
          <p className="text-xs text-[#929B94] mt-1">
            Permanently remove your profile, workout history, meals, recovery logs, body metrics, and AI chat threads.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDeleteAccount}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete Account</span>
        </button>
      </div>
    </div>
  );
}
