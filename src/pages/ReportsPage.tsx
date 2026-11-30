import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Download, FileText } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function ReportsPage() {
  const { showToast } = useToast();
  const [range, setRange] = useState<'weekly' | 'monthly' | 'custom'>('weekly');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [report, setReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = async (r = range) => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/report', {
        params: {
          range: r,
          start: r === 'custom' ? customStart : undefined,
          end: r === 'custom' ? customEnd : undefined,
        },
      });
      setReport(res.data.report);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to compile report.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (range !== 'custom') loadReport(range);
  }, [range]);

  const handleDownloadPdf = () => {
    if (!report) return;
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('FitForge Personal Fitness Report', 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(
      `Athlete: ${report.userName} | Period: ${report.period.startKey} to ${report.period.endKey}`,
      14,
      28
    );

    autoTable(doc, {
      startY: 36,
      head: [['Metric Category', 'Summary Details']],
      body: [
        [
          'Body Weight',
          `Start: ${report.weight.startingKg ?? 'N/A'} kg | End: ${report.weight.endingKg ?? 'N/A'} kg | Change: ${report.weight.changeKg ?? 'N/A'} kg`,
        ],
        [
          'Workouts',
          `Completed: ${report.workouts.completedCount} sessions | Total Time: ${report.workouts.totalMinutes} min`,
        ],
        [
          'Nutrition',
          `Avg Calories: ${report.nutrition.avgCalories} kcal (Target ${report.nutrition.calorieTarget}) | Avg Protein: ${report.nutrition.avgProtein} g (Target ${report.nutrition.proteinTarget} g)`,
        ],
        [
          'Recovery',
          `Avg Sleep: ${report.recovery.avgSleepHours} hrs | Avg Soreness: ${report.recovery.avgSoreness}/10 | Avg Fatigue: ${report.recovery.avgFatigue}/10`,
        ],
      ],
    });

    if (report.personalRecords?.length > 0) {
      autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 10,
        head: [['Exercise PR', 'Max Weight (kg)', 'Max Reps', 'Best Volume']],
        body: report.personalRecords.map((pr: any) => [
          pr.exerciseName,
          String(pr.maxWeightKg),
          String(pr.maxReps),
          String(pr.bestVolume),
        ]),
      });
    }

    if (report.workouts?.sessions?.length > 0) {
      autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 10,
        head: [['Date', 'Workout Plan', 'Duration (min)']],
        body: report.workouts.sessions.map((s: any) => [
          s.dateKey,
          s.planName,
          String(s.durationMinutes || 0),
        ]),
      });
    }

    doc.save(`FitForge_Report_${report.period.startKey}_${report.period.endKey}.pdf`);
    showToast('PDF report downloaded.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F5F7F5]">Personal Fitness Reports</h2>
          <p className="text-xs text-[#929B94] mt-1">
            Compile verified training, nutrition, body weight, and recovery summaries into a downloadable PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-[#111613] border border-[#26332B]">
            {(['weekly', 'monthly', 'custom'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
                  range === r ? 'bg-[#78E6A0] text-[#090B0A] font-semibold' : 'text-[#929B94]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {range === 'custom' && (
            <>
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
                onClick={() => loadReport('custom')}
                className="px-3 py-1.5 rounded-lg border border-[#26332B] text-xs font-medium text-[#78E6A0]"
              >
                Compile
              </button>
            </>
          )}

          <button
            type="button"
            disabled={!report || loading}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] disabled:opacity-50 text-xs sm:text-sm font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {loading || !report ? (
        <div className="h-64 rounded-xl bg-[#171E19] border border-[#26332B] animate-pulse" />
      ) : (
        <div className="rounded-xl bg-[#171E19] border border-[#26332B] p-6 space-y-6">
          <div className="flex items-start justify-between border-b border-[#26332B] pb-4">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-[#78E6A0]" />
              <div>
                <h3 className="font-display text-lg font-bold text-[#F5F7F5]">{report.userName} — Report Preview</h3>
                <p className="text-xs font-mono text-[#929B94]">
                  {report.period.startKey} to {report.period.endKey} ({report.period.type})
                </p>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="rounded-lg bg-[#111613] border border-[#26332B] p-4">
              <div className="text-xs text-[#929B94]">Weight Change</div>
              <div className="mt-1 font-mono font-bold text-[#F5F7F5] tabular-nums">
                {report.weight.startingKg ?? '—'} → {report.weight.endingKg ?? '—'} kg
              </div>
              <div className="text-xs text-[#78E6A0] font-mono mt-0.5">
                {report.weight.changeKg != null ? `${report.weight.changeKg > 0 ? '+' : ''}${report.weight.changeKg} kg` : 'No entries'}
              </div>
            </div>
            <div className="rounded-lg bg-[#111613] border border-[#26332B] p-4">
              <div className="text-xs text-[#929B94]">Workouts Completed</div>
              <div className="mt-1 font-mono font-bold text-[#F5F7F5] tabular-nums">
                {report.workouts.completedCount} sessions
              </div>
              <div className="text-xs text-[#929B94] font-mono mt-0.5">{report.workouts.totalMinutes} total min</div>
            </div>
            <div className="rounded-lg bg-[#111613] border border-[#26332B] p-4">
              <div className="text-xs text-[#929B94]">Nutrition Average</div>
              <div className="mt-1 font-mono font-bold text-[#F5F7F5] tabular-nums">
                {report.nutrition.avgCalories} kcal / day
              </div>
              <div className="text-xs text-[#929B94] font-mono mt-0.5">
                {report.nutrition.avgProtein} g protein / day
              </div>
            </div>
            <div className="rounded-lg bg-[#111613] border border-[#26332B] p-4">
              <div className="text-xs text-[#929B94]">Recovery Summary</div>
              <div className="mt-1 font-mono font-bold text-[#F5F7F5] tabular-nums">
                {report.recovery.avgSleepHours} hrs sleep
              </div>
              <div className="text-xs text-[#929B94] font-mono mt-0.5">
                Soreness {report.recovery.avgSoreness}/10 · Fatigue {report.recovery.avgFatigue}/10
              </div>
            </div>
          </div>

          {report.goals?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-[#929B94] mb-2">Goal Progress</h4>
              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {report.goals.map((g: any) => (
                  <div key={g._id} className="rounded-lg bg-[#111613] border border-[#26332B] p-3 flex justify-between">
                    <span className="text-[#F5F7F5]">{g.title}</span>
                    <span className="font-mono text-[#78E6A0]">
                      {g.currentValue} / {g.targetValue} {g.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
