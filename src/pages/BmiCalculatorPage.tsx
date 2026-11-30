import React, { useEffect, useState } from 'react';
import { Calculator } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function BmiCalculatorPage() {
  const { user } = useAuth();
  const [weightKg, setWeightKg] = useState(user?.onboarding?.personal?.currentWeightKg || 70);
  const [heightCm, setHeightCm] = useState(user?.onboarding?.personal?.heightCm || 172);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/metrics/body');
        const list = res.data.metrics || [];
        setHistory(list);
        if (list[0]) {
          setWeightKg(list[0].weightKg);
          setHeightCm(list[0].heightCm);
        }
      } catch {
        // Ignore
      }
    })();
  }, []);

  const heightM = heightCm / 100;
  const bmi = heightM > 0 ? Number((weightKg / (heightM * heightM)).toFixed(1)) : 0;

  let category = 'Normal weight';
  let categoryColor = 'text-[#78E6A0]';
  if (bmi < 18.5) {
    category = 'Underweight';
    categoryColor = 'text-sky-300';
  } else if (bmi < 25) {
    category = 'Normal weight';
    categoryColor = 'text-[#78E6A0]';
  } else if (bmi < 30) {
    category = 'Overweight';
    categoryColor = 'text-amber-300';
  } else {
    category = 'Obesity';
    categoryColor = 'text-rose-400';
  }

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl bg-[#171E19] border border-[#26332B] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-5 h-5 text-[#78E6A0]" />
            <h2 className="font-display text-lg font-bold text-[#F5F7F5]">BMI Calculator</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#929B94] mb-1.5">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                min={25}
                max={350}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#F5F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#929B94] mb-1.5">Height (cm)</label>
              <input
                type="number"
                min={100}
                max={250}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#F5F7F5]"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#111613] border border-[#26332B] p-5">
            <div className="text-xs text-[#929B94]">Computed Body Mass Index (Weight / Height²)</div>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="font-display text-4xl font-bold font-mono tabular-nums text-[#F5F7F5]">{bmi}</span>
              <span className={`text-sm font-semibold ${categoryColor}`}>{category}</span>
            </div>
            <p className="mt-3 text-xs text-[#929B94] leading-relaxed">
              BMI is a screening indicator, not a complete assessment of health or body composition. Athletes and strength trainees with higher lean muscle mass may read above 25 without excess body fat.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl bg-[#171E19] border border-[#26332B] p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#F5F7F5]">Standard Adult BMI Categories</h3>
          <div className="divide-y divide-[#26332B] text-sm">
            {[
              { range: 'Below 18.5', label: 'Underweight' },
              { range: '18.5 – 24.9', label: 'Normal weight' },
              { range: '25.0 – 29.9', label: 'Overweight' },
              { range: '30.0 and above', label: 'Obesity' },
            ].map((row) => (
              <div key={row.label} className="py-3 flex justify-between items-center">
                <span className="text-[#F5F7F5]">{row.label}</span>
                <span className="font-mono text-xs tabular-nums text-[#929B94]">{row.range}</span>
              </div>
            ))}
          </div>

          {history.length > 0 && (
            <div className="pt-3 border-t border-[#26332B]">
              <h4 className="text-xs font-medium text-[#929B94] mb-2">Recent Recorded BMI Entries</h4>
              <div className="space-y-1.5 text-xs">
                {history.slice(0, 5).map((h) => (
                  <div key={h._id} className="flex justify-between font-mono tabular-nums">
                    <span className="text-[#929B94]">{h.dateKey}</span>
                    <span className="text-[#F5F7F5]">
                      {h.bmi} ({h.bmiCategory})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
