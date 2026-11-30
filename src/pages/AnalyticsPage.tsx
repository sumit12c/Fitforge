import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function AnalyticsPage() {
  const { showToast } = useToast();
  const [range, setRange] = useState<'7d' | '30d' | '90d' | 'custom'>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async (selectedRange = range) => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/overview', {
        params: {
          range: selectedRange,
          start: selectedRange === 'custom' ? customStart : undefined,
          end: selectedRange === 'custom' ? customEnd : undefined,
        },
      });
      setData(res.data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load analytics.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (range !== 'custom') loadAnalytics(range);
  }, [range]);

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F5F7F5]">Progress Analytics</h2>
          {data?.range && (
            <p className="text-xs font-mono text-[#929B94] mt-1">
              Window: {data.range.startKey} to {data.range.endKey}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-[#111613] border border-[#26332B]">
            {(['7d', '30d', '90d', 'custom'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  range === r ? 'bg-[#78E6A0] text-[#090B0A] font-semibold' : 'text-[#929B94] hover:text-[#F5F7F5]'
                }`}
              >
                {r === 'custom' ? 'Custom' : r.toUpperCase()}
              </button>
            ))}
          </div>

          {range === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg bg-[#111613] border border-[#26332B] px-2.5 py-1.5 text-xs text-[#F5F7F5]"
              />
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg bg-[#111613] border border-[#26332B] px-2.5 py-1.5 text-xs text-[#F5F7F5]"
              />
              <button
                type="button"
                onClick={() => loadAnalytics('custom')}
                className="px-3 py-1.5 rounded-lg bg-[#78E6A0] text-[#090B0A] text-xs font-semibold"
              >
                Apply
              </button>
            </div>
          )}
        </div>
      </div>

      {loading || !data ? (
        <div className="grid lg:grid-cols-2 gap-6 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 rounded-xl bg-[#171E19] border border-[#26332B]" />
          ))}
        </div>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
              <div className="text-xs text-[#929B94]">Workouts Completed</div>
              <div className="mt-1.5 font-display text-2xl font-bold font-mono tabular-nums text-[#78E6A0]">
                {data.workoutSummary.totalCompleted}
              </div>
              <div className="text-xs text-[#929B94] font-mono tabular-nums">
                {data.workoutSummary.totalDurationMin} total min
              </div>
            </div>
            <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
              <div className="text-xs text-[#929B94]">Avg Daily Calories</div>
              <div className="mt-1.5 font-display text-2xl font-bold font-mono tabular-nums text-[#F5F7F5]">
                {data.nutritionSummary.avgCalories} kcal
              </div>
            </div>
            <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
              <div className="text-xs text-[#929B94]">Avg Daily Protein</div>
              <div className="mt-1.5 font-display text-2xl font-bold font-mono tabular-nums text-[#F5F7F5]">
                {data.nutritionSummary.avgProtein} g
              </div>
            </div>
            <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-4">
              <div className="text-xs text-[#929B94]">Avg Sleep Duration</div>
              <div className="mt-1.5 font-display text-2xl font-bold font-mono tabular-nums text-[#F5F7F5]">
                {data.recoverySummary.avgSleep} hrs
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Weight Trend */}
            <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
              <h3 className="font-display text-base font-semibold text-[#F5F7F5] mb-3">Weight Analytics</h3>
              {data.weightSeries.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.weightSeries}>
                      <CartesianGrid stroke="#26332B" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="dateKey" stroke="#929B94" fontSize={11} />
                      <YAxis domain={['dataMin - 2', 'dataMax + 2']} stroke="#929B94" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#111613', borderColor: '#26332B', borderRadius: '8px' }} />
                      <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#78E6A0" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-[#929B94]">
                  No weight measurements in selected date range.
                </div>
              )}
            </div>

            {/* Workouts per Week & Volume */}
            <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
              <h3 className="font-display text-base font-semibold text-[#F5F7F5] mb-3">
                Weekly Training Consistency
              </h3>
              {data.workoutSummary.weeklyFrequency.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.workoutSummary.weeklyFrequency}>
                      <CartesianGrid stroke="#26332B" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="week" stroke="#929B94" fontSize={11} />
                      <YAxis stroke="#929B94" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#111613', borderColor: '#26332B', borderRadius: '8px' }} />
                      <Bar dataKey="completed" name="Completed Workouts" fill="#78E6A0" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-[#929B94]">
                  No completed workouts in selected date range.
                </div>
              )}
            </div>

            {/* Nutrition Calories & Protein */}
            <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
              <h3 className="font-display text-base font-semibold text-[#F5F7F5] mb-3">
                Nutrition Trends (Calories & Protein)
              </h3>
              {data.nutritionSummary.dailySeries.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.nutritionSummary.dailySeries}>
                      <CartesianGrid stroke="#26332B" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="dateKey" stroke="#929B94" fontSize={11} />
                      <YAxis stroke="#929B94" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#111613', borderColor: '#26332B', borderRadius: '8px' }} />
                      <Bar dataKey="calories" name="Calories (kcal)" fill="#35C878" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="protein" name="Protein (g)" fill="#78E6A0" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-[#929B94]">
                  No meals logged in selected date range.
                </div>
              )}
            </div>

            {/* Recovery Trends */}
            <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
              <h3 className="font-display text-base font-semibold text-[#F5F7F5] mb-3">
                Recovery Trends (Sleep, Soreness & Fatigue)
              </h3>
              {data.recoverySummary.logs.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.recoverySummary.logs}>
                      <CartesianGrid stroke="#26332B" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="dateKey" stroke="#929B94" fontSize={11} />
                      <YAxis stroke="#929B94" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#111613', borderColor: '#26332B', borderRadius: '8px' }} />
                      <Line type="monotone" dataKey="sleepDurationHours" name="Sleep (hrs)" stroke="#78E6A0" strokeWidth={2} />
                      <Line type="monotone" dataKey="muscleSoreness" name="Soreness" stroke="#F59E0B" strokeWidth={2} />
                      <Line type="monotone" dataKey="fatigue" name="Fatigue" stroke="#929B94" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-xs text-[#929B94]">
                  No recovery logs in selected date range.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
