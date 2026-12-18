import { useEffect, useRef, useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import { formatAmount, formatTime, type Bill } from '@/lib/bill';

interface BillItemProps {
  bill: Bill;
  onEdit: (bill: Bill) => void;
  onDelete: (id: string) => void;
  index: number;
  selectMode?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  onLongPress?: () => void;
}

export default function BillItem({
  bill,
  onEdit,
  onDelete,
  index,
  selectMode = false,
  selected = false,
  onToggleSelect,
  onLongPress,
}: BillItemProps) {
  const isExpense = bill.type === 'expense';

  const [confirming, setConfirming] = useState(false);
  const [flying, setFlying] = useState(false);
  const confirmTimer = useRef<number | null>(null);

  const pressTimer = useRef<number | null>(null);
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);
  const longPressFired = useRef(false);

  useEffect(() => {
    if (confirming) {
      confirmTimer.current = window.setTimeout(() => setConfirming(false), 3000);
      return () => {
        if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
      };
    }
  }, [confirming]);

  useEffect(() => {
    return () => clearPress();
  }, []);

  function clearPress() {
    if (pressTimer.current !== null) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    pressOrigin.current = null;
    longPressFired.current = false;
  }

  const handleDelete = () => {
    if (confirming) {
      setFlying(true);
      if (confirmTimer.current) window.clearTimeout(confirmTimer.current);
      window.setTimeout(() => onDelete(bill.id), 460);
    } else {
      setConfirming(true);
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (selectMode || !onLongPress) return;
    longPressFired.current = false;
    pressOrigin.current = { x: e.clientX, y: e.clientY };
    pressTimer.current = window.setTimeout(() => {
      pressTimer.current = null;
      longPressFired.current = true;
      navigator.vibrate?.(15);
      onLongPress();
    }, 450);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const o = pressOrigin.current;
    if (o && Math.abs(e.clientX - o.x) + Math.abs(e.clientY - o.y) > 10) {
      clearPress();
    }
  };

  const onClickRow = () => {
    if (longPressFired.current) {
      longPressFired.current = false;
      return;
    }
    if (selectMode && onToggleSelect) {
      onToggleSelect();
    }
  };

  return (
    <div
      className={`group flex items-center gap-3 rounded-2xl px-3 py-3 transition-all duration-200 ${
        selected ? 'bg-zinc-100 ring-2 ring-zinc-900' : 'bg-white hover:bg-zinc-50'
      } ${flying ? 'pointer-events-none' : ''} ${selectMode ? 'cursor-pointer' : ''}`}
      style={{
        animation: `list-in 0.3s cubic-bezier(0.16,1,0.3,1) ${Math.min(index * 40, 240)}ms both`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={clearPress}
      onPointerCancel={clearPress}
      onPointerLeave={clearPress}
      onClick={onClickRow}
    >
      {/* tag */}
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-transform duration-200 ${
          isExpense ? 'bg-expense-50 text-expense-600' : 'bg-income-50 text-income-600'
        } ${selectMode ? 'scale-90' : ''}`}
      >
        {isExpense ? '支出' : '收入'}
      </span>

      {/* main */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium text-zinc-800">{bill.note}</p>
        <p className="mt-0.5 text-[12px] font-medium tabular-nums text-zinc-500">
          {formatTime(bill.createdAt)}
        </p>
      </div>

      {/* amount */}
      <div className="shrink-0 text-right">
        <p
          className={`text-[15px] font-semibold tabular-nums ${isExpense ? 'text-expense' : 'text-income'}`}
        >
          {isExpense ? '−' : '+'}¥{formatAmount(bill.amount)}
        </p>
      </div>

      {/* actions / select indicator */}
      {selectMode ? (
        <span
          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-all duration-200 ${
            selected
              ? 'scale-105 border-zinc-900 bg-zinc-900 text-white'
              : 'border-zinc-300 bg-white text-transparent'
          }`}
        >
          <Check size={14} strokeWidth={3} />
        </span>
      ) : (
        <div
          className="flex shrink-0 items-center gap-0.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => onEdit(bill)}
            aria-label="编辑"
            className="grid h-8 w-8 place-items-center rounded-full text-zinc-300 transition-all hover:bg-zinc-100 hover:text-zinc-600 active:scale-90"
          >
            <Pencil size={15} />
          </button>

          {confirming ? (
            <div className="flex items-center gap-1" key="confirm">
              <button
                onClick={handleDelete}
                aria-label="确认删除"
                className="flex h-8 items-center gap-1 rounded-full bg-expense px-2.5 text-[11px] font-semibold text-white shadow-sm animate-confirm-pop"
              >
                <Trash2 size={13} className={flying ? 'animate-fly-to-trash' : ''} />
                {flying ? '' : '删除'}
              </button>
              <button
                onClick={() => setConfirming(false)}
                aria-label="取消删除"
                className="grid h-8 w-8 place-items-center rounded-full text-zinc-300 transition-all hover:bg-zinc-100 hover:text-zinc-600 active:scale-90"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <button
              key="idle"
              onClick={handleDelete}
              aria-label="删除"
              className="grid h-8 w-8 place-items-center rounded-full text-zinc-300 transition-all hover:bg-expense-50 hover:text-expense active:scale-90"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
