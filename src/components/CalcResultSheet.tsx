import { useEffect } from 'react';
import { Check, ChevronLeft, X } from 'lucide-react';
import { formatAmount, type Bill } from '@/lib/bill';

interface CalcResultSheetProps {
  bills: Bill[];
  onClose: () => void;
  onBack: () => void;
}

export default function CalcResultSheet({
  bills,
  onClose,
  onBack,
}: CalcResultSheetProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  let net = 0;
  for (const b of bills) net += b.type === 'income' ? b.amount : -b.amount;

  const displayBills = [...bills].reverse();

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
            <ChevronLeft
              size={18}
              className="text-zinc-500"
              onClick={onBack}
              style={{ cursor: 'pointer' }}
            />
            <h2 className="text-[17px] font-semibold text-zinc-800">计算结果</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600"
          >
            <X size={18} />
          </button>
        </div>

        {/* detail list */}
        {displayBills.length > 0 ? (
          <div className="space-y-2 max-h-[45vh] overflow-y-auto pr-1 mb-4">
            {displayBills.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition-colors"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                    b.type === 'expense' ? 'bg-expense/15 text-expense-600' : 'bg-income/15 text-income-600'
                  }`}
                >
                  {b.type === 'expense' ? '支' : '收'}
                </span>
                <span className="min-w-0 flex-1 truncate text-[14px] text-zinc-800">{b.note}</span>
                <span
                  className={`shrink-0 text-[14px] font-semibold tabular-nums ${
                    b.type === 'expense' ? 'text-expense-600' : 'text-income-600'
                  }`}
                >
                  {b.type === 'expense' ? '−' : '+'}
                  {formatAmount(b.amount)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-zinc-400 text-[13px] mb-4">
            没有选中账单
          </div>
        )}

        {/* divider + total */}
        <div className="border-t border-zinc-100 my-3" />
        <div className="flex items-center justify-between py-2">
          <span className="text-[13px] font-medium text-zinc-500">
            {net >= 0 ? '净收入' : '净支出'}
          </span>
          <span
            className={`text-2xl font-semibold tabular-nums ${
              net >= 0 ? 'text-income-600' : 'text-expense-600'
            }`}
          >
            {net >= 0 ? '+' : '−'}¥{formatAmount(Math.abs(net))}
          </span>
        </div>

        {/* actions */}
        <div className="mt-4 flex gap-3">
          <button
            onClick={onBack}
            className="flex-1 rounded-2xl bg-zinc-100 py-3 text-[15px] font-medium text-zinc-600 transition hover:bg-zinc-200 active:scale-95"
          >
            返回调整
          </button>
          <button
            onClick={onClose}
            className="flex-1 rounded-2xl bg-zinc-900 py-3 text-[15px] font-medium text-white transition hover:bg-zinc-800 active:scale-95"
          >
            <span className="flex items-center justify-center gap-1.5">
              <Check size={16} />
              完成
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}