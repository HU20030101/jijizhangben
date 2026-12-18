import type { BillType, TypeFilter as TypeFilterValue } from '@/lib/bill';

interface TypeFilterProps {
  value: TypeFilterValue;
  onChange: (v: TypeFilterValue) => void;
}

const OPTIONS: { key: TypeFilterValue; label: string; activeClass: string }[] = [
  { key: 'all', label: '全部', activeClass: 'text-zinc-800' },
  { key: 'expense' as BillType, label: '仅支出', activeClass: 'text-expense' },
  { key: 'income' as BillType, label: '仅收入', activeClass: 'text-income' },
];

export default function TypeFilter({ value, onChange }: TypeFilterProps) {
  return (
    <div className="grid grid-cols-3 gap-2 rounded-2xl bg-zinc-100 p-1">
      {OPTIONS.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => onChange(opt.key)}
            className={`rounded-xl py-2 text-[13px] font-medium transition-all duration-300 ${
              active ? `bg-white shadow-sm ${opt.activeClass}` : 'text-zinc-500 hover:text-zinc-600'
            }`}
          >
            <span key={String(active)} className={`inline-block ${active ? 'animate-toggle-pop' : ''}`}>
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
