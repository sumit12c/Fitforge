import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function NotificationsPage() {
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load notifications.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not mark notifications read.'), 'error');
    }
  };

  const dismiss = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not dismiss notification.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F5F7F5]">Notifications & Check-Ins</h2>
          <p className="text-xs text-[#929B94] mt-1">
            Automated daily weight check-in reminders and personal record alerts.
          </p>
        </div>
        {notifications.some((n) => !n.read) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#26332B] hover:border-[#78E6A0] text-xs font-medium text-[#78E6A0]"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-40 rounded-xl bg-[#171E19] border border-[#26332B] animate-pulse" />
      ) : notifications.length === 0 ? (
        <div className="rounded-xl bg-[#171E19] border border-dashed border-[#26332B] p-10 text-center">
          <Bell className="w-7 h-7 text-[#929B94] mx-auto mb-2" />
          <p className="text-sm text-[#929B94]">You have no notifications right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
                n.read ? 'bg-[#111613] border-[#26332B]' : 'bg-[#171E19] border-[#78E6A0]/45'
              }`}
            >
              <div>
                <div className="text-xs font-mono text-[#929B94]">
                  {n.dateKey} · {n.type.replace('_', ' ')} {!n.read ? '· Unread' : ''}
                </div>
                <h3 className="text-sm font-semibold text-[#F5F7F5] mt-1">{n.title}</h3>
                <p className="text-xs text-[#929B94] mt-1">{n.message}</p>
                {n.actionUrl && (
                  <Link to={n.actionUrl} className="inline-block mt-2 text-xs text-[#78E6A0] hover:underline">
                    Open Module
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(n._id)}
                className="p-1.5 text-[#929B94] hover:text-rose-400"
                aria-label="Dismiss notification"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
