import { useMemo } from 'react';
import { ChevronDown, Inbox } from 'lucide-react';
import BillItem from '@/components/BillItem';
import { formatAmount, groupByDay, type Bill } from '@/lib/bill';

interface BillListProps {
  bills: Bill[];
  onEdit: (bill: Bill) => void;
  onDelete: (id: string) => void;
  onSelectDay?: (dayKey: string) => void;
  filtered?: boolean;
  selectMode?: boolean;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  onLongPressBill?: (bill: Bill) => void;
}

export default function BillList({
  bills,
  onEdit,
  onDelete,
  onSelectDay,
  filtered,
  selectMode,
  selectedIds,
  onToggleSelect,
  onLongPressBill,
}: BillListProps) {
  const groups = useMemo(() => groupByDay(bills), [bills]);

  if (bills.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-zinc-50">
          <Inbox size={28} className={filtered ? 'text-zinc-200' : 'text-zinc-300'} />
        </div>
        {filtered ? (
          <>
            <p className="mt-4 text-[14px] text-zinc-400">当前筛选条件下没有账单</p>
            <p className="mt-1 text-[12px] text-zinc-300">试试调整筛选或清除条件</p>
          </>
        ) : (
          <>
            <p className="mt-4 text-[14px] text-zinc-400">还没有账单记录</p>
            <p className="mt-1 text-[12px] text-zinc-300">在下方输入一句话开始记账</p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.key}>
          <button
            type="button"
            onClick={() => onSelectDay?.(group.key)}
            aria-label={`查看 ${group.label} 的全部账单`}
            disabled={!onSelectDay}
            className={`group/head -mx-1 mb-2.5 flex w-[calc(100%+8px)] items-center justify-between rounded-xl px-1 py-1 transition-colors ${
              onSelectDay ? 'hover:bg-zinc-50 active:bg-zinc-100' : 'cursor-default'
            }`}
          >
            <span className="flex items-center gap-1">
              <span className="text-[12px] font-medium text-zinc-400">{group.label}</span>
              <ChevronDown
                size={12}
                className="text-zinc-300 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/head:translate-y-0.5 group-hover/head:text-zinc-400"
              />
            </span>
            <span className="text-[11px] text-zinc-300 tabular-nums transition-colors group-hover/head:text-zinc-400">
              支出 ¥{formatAmount(group.dayExpense)}
              {group.dayIncome > 0 && (
                <span className="text-income"> · 收入 ¥{formatAmount(group.dayIncome)}</span>
              )}
            </span>
          </button>
          <div className="space-y-1.5">
            {group.bills.map((bill, i) => (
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
        </section>
      ))}
    </div>
  );
}
