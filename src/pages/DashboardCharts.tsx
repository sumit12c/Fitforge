import React from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';

interface DashboardChartsData {
  weeklyActivity: Array<{ dateKey: string; label: string; workouts: number; minutes: number }>;
  weightProgression: Array<{ dateKey: string; weightKg: number; bmi: number }>;
}

export default function DashboardCharts({ charts }: { charts: DashboardChartsData }) {
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Weekly Workout Activity</h3>
            <p className="text-xs text-[#929B94]">Completed training minutes over the last 7 days</p>
          </div>
          <Link to="/workouts" className="text-xs text-[#78E6A0] hover:underline">
            Open Workouts
          </Link>
        </div>
        {charts.weeklyActivity.some((day) => day.minutes > 0) ? (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.weeklyActivity}>
                <CartesianGrid stroke="#26332B" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" stroke="#929B94" fontSize={12} tickLine={false} />
                <YAxis stroke="#929B94" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111613',
                    borderColor: '#26332B',
                    borderRadius: '8px',
                    color: '#F5F7F5',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="minutes" name="Minutes" fill="#78E6A0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-[#26332B] rounded-lg p-6">
            <p className="text-sm text-[#929B94]">No completed workouts recorded in the last 7 days.</p>
            <Link
              to="/workouts/session"
              className="mt-3 px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-xs font-semibold"
            >
              Start First Session
            </Link>
          </div>
        )}
      </div>

      <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Weight Progression</h3>
            <p className="text-xs text-[#929B94]">Last 30 days historical entries (kg)</p>
          </div>
          <Link to="/body-metrics" className="text-xs text-[#78E6A0] hover:underline">
            Log Measurement
          </Link>
        </div>
        {charts.weightProgression.length > 0 ? (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.weightProgression}>
                <CartesianGrid stroke="#26332B" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="dateKey" stroke="#929B94" fontSize={11} tickLine={false} />
                <YAxis domain={['dataMin - 2', 'dataMax + 2']} stroke="#929B94" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111613',
                    borderColor: '#26332B',
                    borderRadius: '8px',
                    color: '#F5F7F5',
                    fontSize: '12px',
                  }}
                />
                <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#78E6A0" strokeWidth={2} dot={{ r: 3, fill: '#78E6A0' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-[#26332B] rounded-lg p-6">
            <p className="text-sm text-[#929B94]">No weight entries logged yet.</p>
            <Link
              to="/body-metrics"
              className="mt-3 px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] text-xs font-semibold"
            >
              Add Weight Entry
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
