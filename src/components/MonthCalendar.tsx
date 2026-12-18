import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { dayKeyOf, formatAmount, type Bill, type Period } from '@/lib/bill';

interface Props {
  bills: Bill[];
  onSelectDay: (k: string) => void;
  selectMode?: boolean;
  selectedDayKeys?: string[];
  onSelectAllPeriod?: () => void;
  currentPeriod?: Period;
}

const WD = ['一', '二', '三', '四', '五', '六', '日'];


const ALL : Record<string,string> = { day: '全选今天', week: '全选本周', month: '全选本月', year: '全选今年' };

export default function MonthCalendar({
  bills, onSelectDay, selectMode = false, selectedDayKeys = [], onSelectAllPeriod, currentPeriod = 'month',
}: Props) {
  const now = new Date();
  const [y, setY] = useState(now.getFullYear());
  const [m, setM] = useState(now.getMonth());

  const selSet = new Set(selectedDayKeys);

  const { perDay, expense, income } = useMemo(() => {
    const map = new Map();
    let ex = 0, inn = 0;
    for (const b of bills) {
      const d = new Date(b.createdAt);
      if (d.getFullYear() !== y || d.getMonth() !== m) continue;
      const c = map.get(d.getDate()) ?? { expense: 0, income: 0 };
      if (b.type === 'expense') { c.expense += b.amount; ex += b.amount; }
      else { c.income += b.amount; inn += b.amount; }
      map.set(d.getDate(), c);
    }
    return { perDay: map, expense: ex, income: inn };
  }, [bills, y, m]);

  const firstOffset = (new Date(y, m, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: firstOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const todayKey = dayKeyOf(new Date());

  const move = (dl: number) => {
    const nm = m + dl;
    if (nm < 0) { setM(11); setY(y - 1); }
    else if (nm > 11) { setM(0); setY(y + 1); }
    else setM(nm);
  };
  return (
    <div className="animate-scale-in">
      <div className="select-none rounded-3xl bg-white p-5 shadow-card">
        <div className="relative mb-3 flex h-10 items-center justify-between px-1">
          <button onClick={() => move(-1)} aria-label="上一月" className="grid h-9 w-9 place-items-center rounded-full bg-zinc-50 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600 active:scale-90"><ChevronLeft size={20} /></button>
          <div className="flex items-center gap-2">
            <span key={y + '-' + m} className="text-[17px] font-semibold tabular-nums text-zinc-800 animate-toggle-pop">{y}年{m + 1}月</span>
            {selectMode && onSelectAllPeriod && (
              <button type="button" onClick={onSelectAllPeriod} className="flex h-7 items-center gap-1 rounded-full bg-zinc-100 px-2.5 text-[11px] font-medium text-zinc-600 transition hover:bg-zinc-200 active:scale-95"><Check size={11} />{ALL[currentPeriod]}</button>
            )}
          </div>
          <button onClick={() => move(1)} aria-label="下一月" className="grid h-9 w-9 place-items-center rounded-full bg-zinc-50 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600 active:scale-90"><ChevronRight size={20} /></button>
        </div>
        <div className="mb-1.5 grid grid-cols-7 gap-1">
          {WD.map(w => <span key={w} className="py-1 text-center text-[12px] font-semibold text-zinc-400">{w}</span>)}
        </div>
        <div key={y + '-' + m} className="grid grid-cols-7 gap-1 animate-fade-in">

          {cells.map((day, idx) => {
            if (day === null) return <div key={'e' + idx} />;
            const key = y + '-' + m + '-' + day;
            const isToday = key === todayKey;
            const isSel = selSet.has(key);
            const c = perDay.get(day);
            return (
              <button key={key} type="button" onClick={() => onSelectDay(key)}
                className={'flex h-14 flex-col items-center justify-center rounded-xl transition-all duration-200 active:scale-95 ' + (isSel ? 'bg-zinc-900' : isToday ? 'bg-zinc-100 ring-1 ring-zinc-300' : 'bg-zinc-50 hover:bg-zinc-100')}>
                <span className={'text-[15px] tabular-nums ' + (isSel ? 'font-bold text-white' : isToday ? 'font-bold text-zinc-900' : 'font-medium text-zinc-700')}>{day}</span>
                <span className="mt-0.5 flex flex-col items-center leading-none">

                  {c && c.expense > 0 && <span className="text-[10px] font-medium tabular-nums text-expense">{formatAmount(c.expense)}</span>}
                  {c && c.income > 0 && <span className="text-[10px] font-medium tabular-nums text-income">{formatAmount(c.income)}</span>}
                </span>
              </button>
            );
          })}

        </div>
        <div className="mt-3 border-t border-zinc-100 pt-3 text-center text-[12px] tabular-nums">
          {expense === 0 && income === 0 ? (
            <span className="text-zinc-300">这个月还没有账单</span>
          ) : (
            <>
              <span className="text-expense">支出 ¥{formatAmount(expense)}</span>
              <span className="text-zinc-200"> · </span>
              <span className="text-income">收入 ¥{formatAmount(income)}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
