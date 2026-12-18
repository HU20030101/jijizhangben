import { useEffect, useMemo } from 'react';
import { Check, ListChecks, X } from 'lucide-react';
import BillItem from '@/components/BillItem';
import { dayKeyTitle, formatAmount, type Bill } from '@/lib/bill';

interface DayDetailSheetProps {
  dayKey: string | null;
  bills: Bill[];
  onClose: () => void;
  onEdit: (bill: Bill) => void;
  onDelete: (id: string) => void;
  selectMode?: boolean;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  onLongPressBill?: (bill: Bill) => void;
  onSelectAllDay?: (dayKey: string) => void;
}

export default function DayDetailSheet({
  dayKey,
  bills,
  onClose,
  onEdit,
  onDelete,
  selectMode,
  selectedIds,
  onToggleSelect,
  onLongPressBill,
  onSelectAllDay,
}: DayDetailSheetProps) {
  const dayBills = useMemo(() => {
    if (!dayKey) return [];
    return bills
      .filter((b) => {
        const d = new Date(b.createdAt);
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        return key === dayKey;
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [dayKey, bills]);

  const totals = useMemo(() => {
    let expense = 0;
    let income = 0;
    for (const b of dayBills) {
      if (b.type === 'expense') expense += b.amount;
      else income += b.amount;
    }
    return { expense, income };
  }, [dayBills]);

  const allSelected = useMemo(
    () => selectMode && dayBills.length > 0 && dayBills.every((b) => selectedIds?.includes(b.id)),
    [selectMode, dayBills, selectedIds],
  );

  useEffect(() => {
    if (!dayKey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dayKey, onClose]);

  if (!dayKey) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="flex max-h-[78vh] w-full max-w-[420px] flex-col rounded-t-3xl bg-white shadow-modal animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 p-6 pb-4">
          <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-zinc-200" />

          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[17px] font-semibold tabular-nums text-zinc-800">{dayKeyTitle(dayKey)}</h2>
            <div className="flex items-center gap-2">
              {selectMode && onSelectAllDay && dayBills.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSelectAllDay(dayKey)}
                  className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium transition-all active:scale-90 ${
                    allSelected
                      ? 'bg-zinc-900 text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {allSelected ? <Check size={12} /> : <ListChecks size={12} />}
                  {allSelected ? '已全选' : '全选今日'}
                </button>
              )}
              <button
                onClick={onClose}
                aria-label="关闭"
                className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600 active:scale-90"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* day totals */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-expense-50 px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-expense-600">
                <span className="h-1.5 w-1.5 rounded-full bg-expense" />
                <span className="text-[11px] font-medium">支出</span>
              </div>
              <p className="mt-1 text-lg font-semibold text-expense tabular-nums">
                ¥{formatAmount(totals.expense)}
              </p>
            </div>
            <div className="rounded-2xl bg-income-50 px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-income-600">
                <span className="h-1.5 w-1.5 rounded-full bg-income" />
                <span className="text-[11px] font-medium">收入</span>
              </div>
              <p className="mt-1 text-lg font-semibold text-income tabular-nums">
                ¥{formatAmount(totals.income)}
              </p>
            </div>
          </div>

          <p className="mt-3 px-1 text-[11px] text-zinc-400">共 {dayBills.length} 笔 · 点击条目可编辑或删除</p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">
          {dayBills.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-[14px] text-zinc-400">这一天没有账单了</p>
            </div>
          ) : (
            <div className="space-y-1.5 pt-2">
              {dayBills.map((bill, i) => (
                <BillItem
                  key={bill.id}
                  bill={bill}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  index={i}
                  selectMode={selectMode}
                  selected={!!selectMode && !!selectedIds?.includes(bill.id)}
                  onToggleSelect={onToggleSelect ? () => onToggleSelect(bill.id) : undefined}
                  onLongPress={onLongPressBill ? () => onLongPressBill(bill) : undefined}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}