import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import {
  formatAmount,
  queryLabel,
  queryRange,
  queryYearsOf,
  todayDateInput,
  type Bill,
  type BillQuery,
  type QueryMode,
} from '@/lib/bill';

interface QuerySheetProps {
  open: boolean;
  bills: Bill[];
  initial: BillQuery | null;
  onClose: () => void;
  onApply: (q: BillQuery) => void;
}

const MODES: QueryMode[] = ['day', 'month', 'year'];
const MODE_TAB_LABELS: Record<QueryMode, string> = { day: '按日', month: '按月', year: '按年' };

export default function QuerySheet({ open, bills, initial, onClose, onApply }: QuerySheetProps) {
  const [mode, setMode] = useState<QueryMode>('day');
  const [dayValue, setDayValue] = useState(todayDateInput());
  const [monthValue, setMonthValue] = useState(todayDateInput().slice(0, 7));
  const [yearValue, setYearValue] = useState(String(new Date().getFullYear()));

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setMode(initial.mode);
      if (initial.mode === 'day') setDayValue(initial.value);
      else if (initial.mode === 'month') setMonthValue(initial.value);
      else setYearValue(initial.value);
    } else {
      setMode('day');
      setDayValue(todayDateInput());
      setMonthValue(todayDateInput().slice(0, 7));
      setYearValue(String(new Date().getFullYear()));
    }
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const value = mode === 'day' ? dayValue : mode === 'month' ? monthValue : yearValue;

  const preview = useMemo(() => {
    if (!open) return null;
    const { start, end } = queryRange(mode, value);
    let count = 0;
    let expense = 0;
    let income = 0;
    for (const b of bills) {
      if (b.createdAt < start || b.createdAt >= end) continue;
      count++;
      if (b.type === 'expense') expense += b.amount;
      else income += b.amount;
    }
    return { count, expense, income };
  }, [open, bills, mode, value]);

  if (!open) return null;

  const years = queryYearsOf(bills);

  const inputClass =
    'w-full rounded-2xl border border-zinc-200 bg-white py-3 pl-10 pr-4 text-[15px] tabular-nums text-zinc-800 outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] rounded-t-3xl bg-white p-6 pb-8 shadow-modal animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-zinc-200" />

        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays size={18} className="text-zinc-700" />
            <h2 className="text-[17px] font-semibold text-zinc-800">查找账单</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600"
          >
            <X size={18} />
          </button>
        </div>

        {/* mode tabs */}
        <div className="mb-4 grid grid-cols-3 gap-2 rounded-2xl bg-zinc-100 p-1">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-xl py-2.5 text-[14px] font-medium transition-all ${
                mode === m ? 'bg-white text-zinc-800 shadow-sm' : 'text-zinc-500'
              }`}
            >
              <span key={String(mode === m)} className={`inline-block ${mode === m ? 'animate-toggle-pop' : ''}`}>
                {MODE_TAB_LABELS[m]}
              </span>
            </button>
          ))}
        </div>

        {/* date picker per mode */}
        <div key={mode} className="relative animate-scale-in">
          <CalendarDays
            size={16}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          {mode === 'day' && (
            <input
              type="date"
              value={dayValue}
              onChange={(e) => setDayValue(e.target.value)}
              className={inputClass}
            />
          )}
          {mode === 'month' && (
            <input
              type="month"
              value={monthValue}
              onChange={(e) => setMonthValue(e.target.value)}
              className={inputClass}
            />
          )}
          {mode === 'year' && (
            <select
              value={yearValue}
              onChange={(e) => setYearValue(e.target.value)}
              className={`${inputClass} appearance-none`}
            >
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y} 年
                </option>
              ))}
            </select>
          )}
        </div>

        {/* live preview */}
        {preview && (
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-zinc-50 px-4 py-3 text-[12px] tabular-nums animate-slide-down">
            <span className="text-zinc-500">{queryLabel(mode, value)}</span>
            {preview.count > 0 ? (
              <span className="flex items-center gap-1.5">
                <span className="text-zinc-400">{preview.count} 笔</span>
                <span className="text-expense">支 ¥{formatAmount(preview.expense)}</span>
                {preview.income > 0 && (
                  <span className="text-income">收 ¥{formatAmount(preview.income)}</span>
                )}
              </span>
            ) : (
              <span className="text-zinc-300">暂无账单</span>
            )}
          </div>
        )}

        {/* actions */}
        <div className="mt-5 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-2xl bg-zinc-100 py-3 text-[15px] font-medium text-zinc-600 transition hover:bg-zinc-200 active:scale-95"
          >
            取消
          </button>
          <button
            onClick={() => onApply({ mode, value })}
            disabled={!value || value.includes('-NaN') || !preview || preview.count === 0}
            className="flex-1 rounded-2xl bg-zinc-900 py-3 text-[15px] font-medium text-white transition hover:bg-zinc-800 active:scale-95 disabled:opacity-30"
          >
            查看账单
          </button>
        </div>
      </div>
    </div>
  );
}
