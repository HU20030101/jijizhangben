import { useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  PERIODS,
  PERIOD_LABELS,
  PERIOD_TAB_LABELS,
  computeStats,
  formatAmount,
  type Bill,
  type Period,
} from '@/lib/bill';

interface StatCardProps {
  bills: Bill[];
  period: Period;
  onPeriodChange: (p: Period) => void;
}

const PERIOD_ORDER: Period[] = ['day', 'week', 'month', 'year'];

export default function StatCard({ bills, period, onPeriodChange }: StatCardProps) {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const cardWidth = useRef(0);

  const index = PERIOD_ORDER.indexOf(period);
  const stats = PERIODS.map((p) => computeStats(bills, p));

  useEffect(() => {
    const measure = () => {
      if (containerRef.current) cardWidth.current = containerRef.current.clientWidth;
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    startX.current = e.clientX;
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setDragX(e.clientX - startX.current);
  };

  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    const threshold = cardWidth.current * 0.18;
    if (dragX <= -threshold && index < PERIOD_ORDER.length - 1) {
      onPeriodChange(PERIOD_ORDER[index + 1]);
    } else if (dragX >= threshold && index > 0) {
      onPeriodChange(PERIOD_ORDER[index - 1]);
    }
    setDragX(0);
  };

  const baseTranslate = -index * 100;
  const dragPercent = cardWidth.current ? (dragX / cardWidth.current) * 100 : 0;
  // non-linear easing during drag (rubbery)
  const easedDrag = dragging ? dragPercent * 0.55 : 0;
  const translate = dragging ? baseTranslate + easedDrag : baseTranslate;

  return (
    <div className="w-full">
      <div
        ref={containerRef}
        className="relative w-full max-w-[400px] mx-auto overflow-hidden rounded-3xl bg-white shadow-card select-none"
        style={{ touchAction: 'pan-y' }}
      >
        {/* edge hint arrows */}
        <button
          aria-label="上一个周期"
          onClick={() => index > 0 && onPeriodChange(PERIOD_ORDER[index - 1])}
          disabled={index === 0}
          className={`absolute left-1.5 top-1/2 -translate-y-1/2 z-10 grid h-7 w-7 place-items-center rounded-full text-zinc-300 transition-all ${
            index === 0 ? 'opacity-0 pointer-events-none' : 'hover:text-zinc-500 hover:bg-zinc-50'
          }`}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          aria-label="下一个周期"
          onClick={() => index < PERIOD_ORDER.length - 1 && onPeriodChange(PERIOD_ORDER[index + 1])}
          disabled={index === PERIOD_ORDER.length - 1}
          className={`absolute right-1.5 top-1/2 -translate-y-1/2 z-10 grid h-7 w-7 place-items-center rounded-full text-zinc-300 transition-all ${
            index === PERIOD_ORDER.length - 1 ? 'opacity-0 pointer-events-none' : 'hover:text-zinc-500 hover:bg-zinc-50'
          }`}
        >
          <ChevronRight size={18} />
        </button>

        <div
          className="flex"
          style={{
            transform: `translateX(${translate}%)`,
            transition: dragging ? 'none' : 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {PERIODS.map((p, i) => {
            const s = stats[i];
            return (
              <div key={p} className="w-full shrink-0 px-8 pt-7 pb-6">
                <div className="flex items-center justify-center gap-1.5 mb-4">
                  <span className="text-[13px] font-medium text-zinc-400 tracking-wide">
                    {PERIOD_LABELS[p]}
                  </span>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2">
                    {s.net >= 0 ? (
                      <ArrowUpRight size={20} className="text-income" strokeWidth={2.4} />
                    ) : (
                      <ArrowDownLeft size={20} className="text-expense" strokeWidth={2.4} />
                    )}
                    <span
                      className={`text-3xl font-semibold tabular-nums tracking-tight ${
                        s.net >= 0 ? 'text-income' : 'text-expense'
                      }`}
                    >
                      {s.net >= 0 ? '+' : '−'}
                      {formatAmount(Math.abs(s.net))}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1.5">
                    {s.net >= 0 ? '净收入' : '净支出'}
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-expense-50 px-3.5 py-3">
                    <div className="flex items-center gap-1.5 text-expense-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-expense" />
                      <span className="text-[11px] font-medium">支出</span>
                    </div>
                    <p className="mt-1 text-lg font-semibold text-expense tabular-nums">
                      ¥{formatAmount(s.totalExpense)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-income-50 px-3.5 py-3">
                    <div className="flex items-center gap-1.5 text-income-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-income" />
                      <span className="text-[11px] font-medium">收入</span>
                    </div>
                    <p className="mt-1 text-lg font-semibold text-income tabular-nums">
                      ¥{formatAmount(s.totalIncome)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* tab indicators */}
      <div className="mt-4 flex items-center justify-center gap-2">
        {PERIODS.map((p) => (
          <button
            key={p}
            onClick={() => onPeriodChange(p)}
            className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-300 ${
              period === p
                ? 'bg-zinc-900 text-white shadow-sm scale-105'
                : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'
            }`}
          >
            {PERIOD_TAB_LABELS[p]}
          </button>
        ))}
      </div>
    </div>
  );
}
