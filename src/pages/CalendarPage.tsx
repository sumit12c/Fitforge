import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, CheckCircle2, Moon, Calendar as CalIcon } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function CalendarPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [cursorDate, setCursorDate] = useState(new Date());
  const [sessions, setSessions] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [selectedDayKey, setSelectedDayKey] = useState(new Date().toISOString().slice(0, 10));
  const [schedulePlanId, setSchedulePlanId] = useState('');

  const loadCalendarData = async () => {
    try {
      const [sessRes, plansRes] = await Promise.all([
        api.get('/workouts/sessions?limit=200'),
        api.get('/workouts/plans'),
      ]);
      setSessions(sessRes.data.sessions || []);
      setPlans(plansRes.data.plans || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load calendar data.'), 'error');
    }
  };

  useEffect(() => {
    loadCalendarData();
  }, []);

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

  const buildMonthGrid = () => {
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday start
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateKey: string; dayNum: number; inMonth: boolean }> = [];

    for (let i = 0; i < startOffset; i++) {
      const d = new Date(year, month, 1 - (startOffset - i));
      cells.push({ dateKey: d.toISOString().slice(0, 10), dayNum: d.getDate(), inMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(Date.UTC(year, month, day));
      cells.push({ dateKey: d.toISOString().slice(0, 10), dayNum: day, inMonth: true });
    }
    return cells;
  };

  const buildWeekGrid = () => {
    const d = new Date(cursorDate);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    return Array.from({ length: 7 }, (_, i) => {
      const curr = new Date(monday);
      curr.setDate(monday.getDate() + i);
      return {
        dateKey: curr.toISOString().slice(0, 10),
        dayNum: curr.getDate(),
        label: curr.toLocaleDateString('en-US', { weekday: 'short' }),
        inMonth: true,
      };
    });
  };

  const sessionsForDay = (dk: string) => sessions.filter((s) => s.dateKey === dk);

  const handleScheduleForSelectedDay = async (type: 'workout' | 'rest') => {
    try {
      if (type === 'rest') {
        await api.post('/workouts/sessions', {
          dateKey: selectedDayKey,
          status: 'rest',
          planName: 'Rest & Recovery Day',
        });
        showToast(`Logged rest day for ${selectedDayKey}.`, 'success');
      } else {
        await api.post('/workouts/sessions', {
          dateKey: selectedDayKey,
          planId: schedulePlanId || undefined,
          planName: schedulePlanId ? undefined : 'Scheduled Training Session',
          status: 'scheduled',
        });
        showToast(`Workout scheduled for ${selectedDayKey}.`, 'success');
      }
      loadCalendarData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update calendar.'), 'error');
    }
  };

  const handleStatusChange = async (sessionId: string, status: string) => {
    try {
      await api.put(`/workouts/sessions/${sessionId}`, { status });
      showToast(`Session marked as ${status}.`, 'success');
      loadCalendarData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update session.'), 'error');
    }
  };

  const handleMoveDate = async (sessionId: string, nextDateKey: string) => {
    if (!nextDateKey) return;
    try {
      await api.put(`/workouts/sessions/${sessionId}`, { dateKey: nextDateKey, status: 'scheduled' });
      showToast(`Workout rescheduled to ${nextDateKey}.`, 'success');
      loadCalendarData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to reschedule workout.'), 'error');
    }
  };

  const statusIndicatorClass = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-[#78E6A0]/20 text-[#78E6A0] border-[#78E6A0]/50';
      case 'missed':
        return 'bg-rose-950/60 text-rose-300 border-rose-500/40';
      case 'rest':
        return 'bg-sky-950/60 text-sky-300 border-sky-500/40';
      default:
        return 'bg-[#111613] text-[#F5F7F5] border-[#26332B]';
    }
  };

  const selectedSessions = sessionsForDay(selectedDayKey);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const next = new Date(cursorDate);
              if (viewMode === 'month') next.setMonth(next.getMonth() - 1);
              else next.setDate(next.getDate() - 7);
              setCursorDate(next);
            }}
            className="p-2 rounded-lg border border-[#26332B] bg-[#111613] hover:border-[#78E6A0]"
            aria-label="Previous period"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="font-display text-xl font-bold text-[#F5F7F5] min-w-[170px] text-center">
            {cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h2>
          <button
            type="button"
            onClick={() => {
              const next = new Date(cursorDate);
              if (viewMode === 'month') next.setMonth(next.getMonth() + 1);
              else next.setDate(next.getDate() + 7);
              setCursorDate(next);
            }}
            className="p-2 rounded-lg border border-[#26332B] bg-[#111613] hover:border-[#78E6A0]"
            aria-label="Next period"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-[#111613] border border-[#26332B]">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                viewMode === 'month' ? 'bg-[#78E6A0] text-[#090B0A]' : 'text-[#929B94]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                viewMode === 'week' ? 'bg-[#78E6A0] text-[#090B0A]' : 'text-[#929B94]'
              }`}
            >
              Weekly
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#929B94]">
        <span>Legend:</span>
        <span className="text-[#78E6A0]">Completed</span>
        <span aria-hidden="true">·</span>
        <span className="text-[#F5F7F5]">Scheduled</span>
        <span aria-hidden="true">·</span>
        <span className="text-sky-300">Rest Day</span>
        <span aria-hidden="true">·</span>
        <span className="text-rose-300">Missed</span>
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <div className="xl:col-span-2 rounded-xl bg-[#171E19] border border-[#26332B] p-4">
          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs text-[#929B94]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1 font-medium">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {(viewMode === 'month' ? buildMonthGrid() : buildWeekGrid()).map((cell) => {
              const daySess = sessionsForDay(cell.dateKey);
              const isSelected = cell.dateKey === selectedDayKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDayKey(cell.dateKey)}
                  className={`min-h-[84px] text-left rounded-lg border p-2 transition-colors flex flex-col justify-between ${
                    isSelected
                      ? 'border-[#78E6A0] bg-[#111613]'
                      : cell.inMonth
                      ? 'border-[#26332B] bg-[#090B0A]/60 hover:border-[#35C878]/50'
                      : 'border-[#26332B]/40 bg-[#090B0A]/25 opacity-50'
                  }`}
                >
                  <span className="font-mono text-xs tabular-nums text-[#F5F7F5]">{cell.dayNum}</span>
                  <div className="space-y-1 mt-1">
                    {daySess.slice(0, 2).map((s) => (
                      <div
                        key={s._id}
                        className={`text-[10px] px-1.5 py-0.5 rounded border truncate ${statusIndicatorClass(s.status)}`}
                      >
                        {s.planName}
                      </div>
                    ))}
                    {daySess.length > 2 && (
                      <div className="text-[10px] text-[#929B94]">+{daySess.length - 2} more</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Inspector */}
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#78E6A0] font-mono">
              <CalIcon className="w-3.5 h-3.5" />
              <span>{selectedDayKey}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-[#F5F7F5] mt-1">Day Schedule</h3>
          </div>

          {selectedSessions.length === 0 ? (
            <p className="text-xs text-[#929B94]">No workout or rest day logged for this date.</p>
          ) : (
            <div className="space-y-3">
              {selectedSessions.map((s) => (
                <div key={s._id} className="rounded-lg bg-[#111613] border border-[#26332B] p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[#F5F7F5]">{s.planName}</div>
                      <div className="text-xs capitalize text-[#929B94]">Status: {s.status.replace('_', ' ')}</div>
                    </div>
                    {s.status !== 'rest' && (
                      <button
                        type="button"
                        onClick={() => navigate(`/workouts/session?sessionId=${s._id}`)}
                        className="text-xs text-[#78E6A0] hover:underline whitespace-nowrap"
                      >
                        Open
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {s.status !== 'completed' && s.status !== 'rest' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(s._id, 'completed')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#78E6A0]/15 text-[#78E6A0] text-xs"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Complete</span>
                      </button>
                    )}
                    {s.status === 'scheduled' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(s._id, 'missed')}
                        className="px-2.5 py-1 rounded border border-[#26332B] text-xs text-rose-300"
                      >
                        Mark Missed
                      </button>
                    )}
                    <input
                      type="date"
                      title="Move to another date"
                      onChange={(e) => handleMoveDate(s._id, e.target.value)}
                      className="rounded bg-[#090B0A] border border-[#26332B] px-2 py-1 text-xs text-[#929B94]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-[#26332B] space-y-3">
            <h4 className="text-xs font-semibold text-[#F5F7F5]">Schedule on {selectedDayKey}</h4>
            <select
              value={schedulePlanId}
              onChange={(e) => setSchedulePlanId(e.target.value)}
              className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3 py-2 text-xs text-[#F5F7F5]"
            >
              <option value="">Quick Custom Session</option>
              {plans.map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleScheduleForSelectedDay('workout')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Workout</span>
              </button>
              <button
                type="button"
                onClick={() => handleScheduleForSelectedDay('rest')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#26332B] text-xs font-medium text-[#F5F7F5]"
              >
                <Moon className="w-3.5 h-3.5 text-sky-300" />
                <span>Log Rest Day</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
