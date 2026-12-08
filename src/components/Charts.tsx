import React, { useMemo, useState } from 'react';
import type { CurrencyCode, TaskItem, TransactionItem } from '../types/lifeOs';
import { computeEffectiveTaskStatus, formatCurrency } from '../utils/lifeOsLogic';

export function CashflowBarChart({
  transactions,
  currency,
}: {
  transactions: TransactionItem[];
  currency: CurrencyCode;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const months = useMemo(() => {
    const result: { key: string; label: string; income: number; expense: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      let income = 0;
      let expense = 0;
      for (const tx of transactions) {
        if (tx.date.startsWith(key)) {
          if (tx.type === 'income') income += tx.amount;
          else expense += tx.amount;
        }
      }
      result.push({ key, label, income, expense });
    }
    return result;
  }, [transactions]);

  const maxVal = Math.max(
    100,
    ...months.map((m) => Math.max(m.income, m.expense))
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 dark:bg-slate-600 inline-block" />
            Expenses
          </span>
        </div>
        {hoveredIdx !== null && months[hoveredIdx] ? (
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
            {months[hoveredIdx].label}: +{formatCurrency(months[hoveredIdx].income, currency)} / -
            {formatCurrency(months[hoveredIdx].expense, currency)}
          </span>
        ) : (
          <span>Last 6 months</span>
        )}
      </div>

      <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
        {months.map((m, idx) => {
          const incomeHeight = Math.max(4, Math.round((m.income / maxVal) * 124));
          const expenseHeight = Math.max(4, Math.round((m.expense / maxVal) * 124));
          return (
            <button
              key={m.key}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              aria-label={`${m.label} cashflow: income ${m.income}, expenses ${m.expense}`}
              className="group flex flex-col items-center justify-end h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md p-1"
            >
              <div className="flex items-end gap-1.5 h-32">
                <div
                  style={{ height: `${m.income > 0 ? incomeHeight : 3}px` }}
                  className="w-4 rounded-t bg-blue-600 group-hover:bg-blue-500 transition-all"
                />
                <div
                  style={{ height: `${m.expense > 0 ? expenseHeight : 3}px` }}
                  className="w-4 rounded-t bg-slate-300 dark:bg-slate-700 group-hover:bg-slate-400 dark:group-hover:bg-slate-600 transition-all"
                />
              </div>
              <span className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                {m.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TaskStatusDonut({ tasks }: { tasks: TaskItem[] }) {
  const counts = useMemo(() => {
    let todo = 0;
    let inProgress = 0;
    let completed = 0;
    let overdue = 0;
    for (const t of tasks) {
      const s = computeEffectiveTaskStatus(t);
      if (s === 'completed') completed += 1;
      else if (s === 'in_progress') inProgress += 1;
      else if (s === 'overdue') overdue += 1;
      else todo += 1;
    }
    return { todo, inProgress, completed, overdue, total: tasks.length };
  }, [tasks]);

  const completionPct =
    counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;

  const segments = [
    { label: 'Completed', value: counts.completed, color: '#16A34A' },
    { label: 'In Progress', value: counts.inProgress, color: '#2563EB' },
    { label: 'To Do', value: counts.todo, color: '#64748B' },
    { label: 'Overdue', value: counts.overdue, color: '#DC2626' },
  ];

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="flex items-center gap-6">
      <div className="relative w-28 h-28 shrink-0">
        <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-slate-100 dark:text-slate-800"
          />
          {counts.total > 0 &&
            segments.map((seg) => {
              if (seg.value === 0) return null;
              const dash = (seg.value / counts.total) * circumference;
              const offset = -cumulative;
              cumulative += dash;
              return (
                <circle
                  key={seg.label}
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="12"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={offset}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {completionPct}%
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Done</span>
        </div>
      </div>

      <div className="flex-1 space-y-2">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              {seg.label}
            </span>
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
              {seg.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
