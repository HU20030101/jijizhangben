import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, ListChecks, X } from 'lucide-react';
import { formatAmount, type Bill } from '@/lib/bill';

interface CalcBarProps {
  bills: Bill[]; // selected bills in selection order
  onRemove: (id: string) => void;
  onClear: () => void;
  onFinish: () => void;
  onSelectAllVisible?: () => void;
  visibleCount?: number;
}

export default function CalcBar({
  bills,
  onRemove,
  onClear,
  onFinish,
  onSelectAllVisible,
  visibleCount = 0,
}: CalcBarProps) {
  const [open, setOpen] = useState(false);

  let net = 0;
  for (const b of bills) net += b.type === 'income' ? b.amount : -b.amount;

  const expression =
    bills.length === 0
      ? '点击账单加入计算'
      : `${bills
          .slice(-4)
          .map((b) => `${b.type === 'income' ? '+' : '−'}${formatAmount(b.amount)}`)
          .join('  ')}${bills.length > 4 ? ` … 共${bills.length}笔` : ''}`;

  return (
    <div className="animate-scale-in">
      <div className="overflow-hidden rounded-3xl bg-zinc-900 text-white shadow-modal">
        {/* summary row */}
        <div className="flex items-center gap-2 px-4 py-3">
          <button
            onClick={() => setOpen((o) => !o)}
            aria-label="展开已选明细"
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            {open ? (
              <ChevronDown size={16} className="shrink-0 text-zinc-500" />
            ) : (
              <ChevronUp size={16} className="shrink-0 text-zinc-500" />
            )}
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-[11px] tabular-nums text-zinc-400">{expression}</span>
              <span
                key={net}
                className={`text-[18px] font-semibold tabular-nums animate-toggle-pop ${
                  net >= 0 ? 'text-income-300' : 'text-expense-300'
                }`}
              >
                {net >= 0 ? '+' : '−'}¥{formatAmount(Math.abs(net))}
              </span>
            </span>
          </button>

          {onSelectAllVisible && visibleCount > 0 && (
            <button
              onClick={onSelectAllVisible}
              aria-label="全选当前可见"
              className="flex h-8 items-center gap-1 rounded-full bg-zinc-800 px-3 text-[11px] font-medium text-zinc-300 transition hover:bg-zinc-700 active:scale-95"
            >
              <ListChecks size={12} />
              全选({visibleCount})
            </button>
          )}

          <button
            onClick={onClear}
            aria-label="清空已选"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white active:scale-90"
          >
            <X size={15} />
          </button>
          <button
            onClick={onFinish}
            className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-white px-4 text-[13px] font-semibold text-zinc-900 transition hover:bg-zinc-100 active:scale-95"
          >
            <Check size={14} />
            完成
          </button>
        </div>

        {/* expanded selected list */}
        {open && (
          <div className="max-h-[38vh] overflow-y-auto border-t border-white/10 px-2 py-2 animate-fade-in">
            {bills.length === 0 ? (
              <p className="py-6 text-center text-[12px] text-zinc-500">还没有选择账单</p>
            ) : (
              [...bills].reverse().map((b) => (
                <div
                  key={b.id}
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/5"
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                      b.type === 'expense' ? 'bg-expense/20 text-expense-300' : 'bg-income/20 text-income-300'
                    }`}
                  >
                    {b.type === 'expense' ? '支' : '收'}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] text-zinc-200">{b.note}</span>
                  <span
                    className={`shrink-0 text-[13px] font-semibold tabular-nums ${
                      b.type === 'expense' ? 'text-expense-300' : 'text-income-300'
                    }`}
                  >
                    {b.type === 'expense' ? '−' : '+'}
                    {formatAmount(b.amount)}
                  </span>
                  <button
                    onClick={() => onRemove(b.id)}
                    aria-label="移除"
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-zinc-500 transition hover:bg-white/10 hover:text-white active:scale-90"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}