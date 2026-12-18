import { useEffect, useState } from 'react';
import { Clock, X } from 'lucide-react';
import {
  datetimeLocalToEpoch,
  epochToDatetimeLocal,
  type Bill,
  type BillType,
} from '@/lib/bill';

interface EditModalProps {
  bill: Bill | null;
  onClose: () => void;
  onConfirm: (updated: { id: string; type: BillType; amount: number; note: string; createdAt: number }) => void;
}

export default function EditModal({ bill, onClose, onConfirm }: EditModalProps) {
  const [type, setType] = useState<BillType>('expense');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [createdAt, setCreatedAt] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (bill) {
      setType(bill.type);
      setAmount(String(bill.amount));
      setNote(bill.note);
      setCreatedAt(epochToDatetimeLocal(bill.createdAt));
      setError('');
    }
  }, [bill]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (bill) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bill, onClose]);

  if (!bill) return null;

  const handleConfirm = () => {
    const n = parseFloat(amount);
    if (Number.isNaN(n) || n <= 0) {
      setError('请输入有效金额');
      return;
    }
    if (!note.trim()) {
      setError('请输入备注');
      return;
    }
    const ts = datetimeLocalToEpoch(createdAt);
    if (ts === null) {
      setError('请输入有效时间');
      return;
    }
    onConfirm({
      id: bill.id,
      type,
      amount: Math.round(n * 100) / 100,
      note: note.trim(),
      createdAt: ts,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] rounded-t-3xl bg-white p-6 pb-8 shadow-modal animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* drag handle */}
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-zinc-200" />

        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[17px] font-semibold text-zinc-800">编辑账单</h2>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600"
          >
            <X size={18} />
          </button>
        </div>

        {/* type toggle */}
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-zinc-100 p-1">
          {(['expense', 'income'] as BillType[]).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`rounded-xl py-2.5 text-[14px] font-medium transition-all ${
                type === t
                  ? t === 'expense'
                    ? 'bg-white text-expense shadow-sm'
                    : 'bg-white text-income shadow-sm'
                  : 'text-zinc-500'
              }`}
            >
              {t === 'expense' ? '支出' : '收入'}
            </button>
          ))}
        </div>

        {/* amount */}
        <label className="mb-1.5 block text-[12px] font-medium text-zinc-500">金额</label>
        <div className="relative mb-4">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[16px] font-medium text-zinc-400">¥</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full rounded-2xl border border-zinc-200 bg-white py-3 pl-8 pr-4 text-[16px] font-medium text-zinc-800 outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
          />
        </div>

        {/* note */}
        <label className="mb-1.5 block text-[12px] font-medium text-zinc-500">备注</label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="说点什么…"
          className="mb-4 w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-[15px] text-zinc-800 outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
        />

        {/* entry time (editable) */}
        <label className="mb-1.5 block text-[12px] font-medium text-zinc-500">录入时间</label>
        <div className="relative mb-4">
          <Clock
            size={16}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            type="datetime-local"
            value={createdAt}
            onChange={(e) => setCreatedAt(e.target.value)}
            className="w-full rounded-2xl border border-zinc-200 bg-white py-3 pl-10 pr-4 text-[15px] tabular-nums text-zinc-800 outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
          />
        </div>

        {error && <p className="mb-3 text-[12px] text-expense animate-slide-down">{error}</p>}

        {/* actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-2xl bg-zinc-100 py-3 text-[15px] font-medium text-zinc-600 transition hover:bg-zinc-200 active:scale-95"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            className="flex-1 rounded-2xl bg-zinc-900 py-3 text-[15px] font-medium text-white transition hover:bg-zinc-800 active:scale-95"
          >
            确认
          </button>
        </div>
      </div>
    </div>
  );
}
