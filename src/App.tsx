import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, CalendarDays, Check, Clock, Download, List, Search, Sparkles, Upload, Wallet, X } from 'lucide-react';
import StatCard from '@/components/StatCard';
import BillList from '@/components/BillList';
import AddBar from '@/components/AddBar';
import EditModal from '@/components/EditModal';
import TypeFilter from '@/components/TypeFilter';
import QuerySheet from '@/components/QuerySheet';
import DayDetailSheet from '@/components/DayDetailSheet';
import MonthCalendar from '@/components/MonthCalendar';
import CalcBar from '@/components/CalcBar';
import CalcResultSheet from '@/components/CalcResultSheet';
import {
  billsToCSV,
  csvToBills,
  datetimeLocalToEpoch,
  downloadText,
  epochToDatetimeLocal,
  genId,
  loadBillsHybrid,
  periodRange,
  queryLabel,
  queryRange,
  saveBills,
  type Bill,
  type BillQuery,
  type BillType,
  type ParsedBill,
  type Period,
  type TypeFilter as TypeFilterValue,
} from '@/lib/bill';

export default function App() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [period, setPeriod] = useState<Period>('month');
  const [editing, setEditing] = useState<Bill | null>(null);
  const [preview, setPreview] = useState<ParsedBill | null>(null);
  const [previewTime, setPreviewTime] = useState<number>(Date.now());
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);
  const [typeFilterValue, setTypeFilterValue] = useState<TypeFilterValue>('all');
  const [query, setQuery] = useState<BillQuery | null>(null);
  const [queryOpen, setQueryOpen] = useState(false);
  const [dayKey, setDayKey] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedDayKeys, setSelectedDayKeys] = useState<string[]>([]);
  const [showCalcResult, setShowCalcResult] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    loadBillsHybrid().then((res) => {
      if (cancelled) return;
      setBills(res.bills);
      hasLoadedRef.current = true;
      if (res.migratedCount > 0) {
        showToast(true, `已从旧版本同步 ${res.migratedCount} 笔账单`);
      }
      if (res.fromFile > 0) {
        showToast(true, `已从账本文件恢复 ${res.fromFile} 笔账单`);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedRef.current) return;
    saveBills(bills);
  }, [bills]);

  const showToast = (ok: boolean, msg: string) => {
    setToast({ ok, msg });
    window.setTimeout(() => setToast(null), 2400);
  };

  const addBill = useCallback((parsed: ParsedBill) => {
    setPreview(parsed);
    setPreviewTime(Date.now());
  }, []);

  const togglePreviewType = () => {
    setPreview((p) => (p ? { ...p, type: p.type === 'expense' ? 'income' : 'expense' } : p));
  };

  const confirmPreview = () => {
    if (!preview) return;
    const bill: Bill = {
      id: genId(),
      type: preview.type,
      amount: preview.amount,
      note: preview.note,
      createdAt: previewTime,
    };
    setBills((prev) => [bill, ...prev]);
    setPreview(null);
    showToast(true, '已保存');
  };

  const cancelPreview = () => setPreview(null);

  const handleEdit = (bill: Bill) => setEditing(bill);

  const handleEditConfirm = (updated: {
    id: string;
    type: BillType;
    amount: number;
    note: string;
    createdAt: number;
  }) => {
    setBills((prev) =>
      prev.map((b) =>
        b.id === updated.id
          ? { ...b, type: updated.type, amount: updated.amount, note: updated.note, createdAt: updated.createdAt }
          : b,
      ),
    );
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    setBills((prev) => prev.filter((b) => b.id !== id));
  };

  const handleExport = () => {
    if (bills.length === 0) {
      showToast(false, '暂无账单可导出');
      return;
    }
    const csv = billsToCSV(bills);
    const date = new Date().toISOString().slice(0, 10);
    downloadText(`账单-${date}.csv`, csv);
    showToast(true, `已导出 ${bills.length} 笔账单`);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const result = csvToBills(text);
      if (result.error || result.bills.length === 0) {
        showToast(false, result.error ?? '导入失败');
        return;
      }
      setBills((prev) => [...result.bills, ...prev]);
      showToast(true, `已导入 ${result.count} 笔账单`);
    };
    reader.onerror = () => showToast(false, '读取文件失败');
    reader.readAsText(file, 'utf-8');
  };

  const totalCount = useMemo(() => bills.length, [bills]);

  const visibleBills = useMemo(() => {
    let result = bills;
    if (typeFilterValue !== 'all') {
      result = result.filter((b) => b.type === typeFilterValue);
    }
    if (query) {
      const { start, end } = queryRange(query.mode, query.value);
      result = result.filter((b) => b.createdAt >= start && b.createdAt < end);
    }
    return result;
  }, [bills, typeFilterValue, query]);

  const selectedBills = useMemo(
    () => bills.filter((b) => selectedIds.includes(b.id)),
    [bills, selectedIds],
  );

  const handleLongPressBill = useCallback((bill: Bill) => {
    setView('list');
    setSelectMode(true);
    setSelectedIds([bill.id]);
  }, []);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const exitSelectMode = useCallback(() => {
    setSelectMode(false);
    setSelectedIds([]);
    setSelectedDayKeys([]);
  }, []);

  const handleSelectAllPeriod = useCallback(() => {
    const { start, end } = periodRange(period);
    const periodBills = bills.filter((b) => b.createdAt >= start && b.createdAt < end);
    const periodBillIds = periodBills.map((b) => b.id);
    const allInSelected = periodBillIds.every((id) => selectedIds.includes(id));
    if (allInSelected) {
      setSelectedIds((prev) => prev.filter((id) => !periodBillIds.includes(id)));
      setSelectedDayKeys([]);
    } else {
      setSelectedIds((prev) => [...prev, ...periodBillIds.filter((id) => !prev.includes(id))]);
      // Add all day keys for this period
      const dayKeys = new Set<string>();
      for (const b of periodBills) {
        const d = new Date(b.createdAt);
        dayKeys.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
      }
      setSelectedDayKeys((prev) => [...prev, ...Array.from(dayKeys).filter((k) => !prev.includes(k))]);
    }
  }, [bills, period, selectedIds]);

  const handleCalcBack = useCallback(() => {
    setShowCalcResult(false);
  }, []);

  const handleSelectAllVisible = useCallback(() => {
    const visibleBillIds = visibleBills.map((b) => b.id);
    const allInSelected = visibleBillIds.every((id) => selectedIds.includes(id));
    if (allInSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleBillIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...prev, ...visibleBillIds.filter((id) => !prev.includes(id))]);
    }
  }, [visibleBills, selectedIds]);

  const handleSelectAllDay = useCallback((dayKey: string) => {
    const dayBills = bills.filter((b) => {
      const d = new Date(b.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      return key === dayKey;
    });
    const dayBillIds = dayBills.map((b) => b.id);
    const allInSelected = dayBillIds.every((id) => selectedIds.includes(id));
    if (allInSelected) {
      setSelectedIds((prev) => prev.filter((id) => !dayBillIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...prev, ...dayBillIds.filter((id) => !prev.includes(id))]);
    }
  }, [bills, selectedIds]);

  const handleCalcClose = useCallback(() => {
    setShowCalcResult(false);
    exitSelectMode();
  }, [exitSelectMode]);

  const handleCalcFinish = useCallback(() => {
    if (selectedBills.length > 0) {
      setShowCalcResult(true);
    } else {
      exitSelectMode();
    }
  }, [selectedBills.length, exitSelectMode]);

  useEffect(() => {
    if (!selectMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exitSelectMode();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectMode, exitSelectMode]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-white">
      <div className="mx-auto flex min-h-screen max-w-[420px] flex-col bg-white">
        {/* hidden import input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={handleImportFile}
        />

        {/* header */}
        <header className="flex items-center justify-between px-5 pt-7 pb-2">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-zinc-900 text-white">
              <Wallet size={17} />
            </div>
            <span className="text-[17px] font-semibold text-zinc-800">极简账本</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-500 tabular-nums">
              {totalCount} 笔
            </span>
            <button
              onClick={() => setQueryOpen(true)}
              aria-label="查找账单"
              className="grid h-8 w-8 place-items-center rounded-full bg-zinc-100 text-zinc-500 transition hover:bg-zinc-200 hover:text-zinc-700 active:scale-90"
            >
              <Search size={15} />
            </button>
            <button
              onClick={handleImportClick}
              aria-label="导入账单"
              className="grid h-8 w-8 place-items-center rounded-full bg-zinc-100 text-zinc-500 transition hover:bg-zinc-200 hover:text-zinc-700 active:scale-90"
            >
              <Upload size={15} />
            </button>
            <button
              onClick={handleExport}
              aria-label="导出账单"
              className="grid h-8 w-8 place-items-center rounded-full bg-zinc-100 text-zinc-500 transition hover:bg-zinc-200 hover:text-zinc-700 active:scale-90"
            >
              <Download size={15} />
            </button>
          </div>
        </header>

        {/* stat card */}
        <div className="px-5 pt-4">
          <StatCard bills={bills} period={period} onPeriodChange={setPeriod} />
        </div>

        {/* list */}
        <main className="flex-1 overflow-y-auto px-5 pt-6 pb-40">
          <div className="mb-4 flex items-center gap-2">
            <h2 className="text-[15px] font-semibold text-zinc-700">
              {view === 'list' ? '账单明细' : '日历'}
            </h2>
            <span className="h-px flex-1 bg-zinc-100" />
            <button
              type="button"
              onClick={() => setView((v) => (v === 'list' ? 'calendar' : 'list'))}
              aria-label={view === 'list' ? '切换到日历视图' : '切换到列表视图'}
              className={'grid h-7 w-7 place-items-center rounded-full transition active:scale-90 ' + (view === 'list' ? 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600' : 'text-expense hover:bg-expense-50')}
            >
              {view === 'list' ? <CalendarDays size={15} /> : <List size={15} />}
            </button>
          </div>

          {view === 'calendar' ? (
            <MonthCalendar
              bills={bills}
              onSelectDay={(k) => setDayKey(k)}
              selectMode={selectMode}
              selectedDayKeys={selectedDayKeys}
              onSelectAllPeriod={handleSelectAllPeriod}
              currentPeriod={period}
            />
          ) : (
            <>
              {/* active query chip */}
              {query && (
                <div className="flex items-center animate-slide-down">
                  <span className="flex items-center gap-2 rounded-full bg-zinc-900 py-1 pl-3.5 pr-1 text-[11px] font-medium text-white">
                    <span className="tabular-nums">{queryLabel(query.mode, query.value)}</span>
                    <span className="tabular-nums text-zinc-400">{visibleBills.length} 笔</span>
                    <button
                      onClick={() => setQuery(null)}
                      aria-label="清除查找条件"
                      className="grid h-5 w-5 place-items-center rounded-full bg-white/15 transition hover:bg-white/25 active:scale-90"
                    >
                      <X size={11} />
                    </button>
                  </span>
                </div>
              )}

              {/* type filter */}
              <div className={`mb-4 ${query ? 'mt-3' : 'mt-4'}`}>
                <TypeFilter value={typeFilterValue} onChange={setTypeFilterValue} />
              </div>

              <BillList
                bills={visibleBills}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onSelectDay={setDayKey}
                filtered={!!query || typeFilterValue !== 'all'}
                selectMode={selectMode}
                selectedIds={selectedIds}
                onToggleSelect={handleToggleSelect}
                onLongPressBill={handleLongPressBill}
              />
            </>
          )}
        </main>

        {/* bottom input bar / calc bar */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30">
          <div className="pointer-events-auto mx-auto max-w-[420px]">
            {selectMode ? (
              <div className="px-5 pb-6">
                <CalcBar
                  bills={selectedBills}
                  onRemove={handleToggleSelect}
                  onClear={() => setSelectedIds([])}
                  onFinish={handleCalcFinish}
                  onSelectAllVisible={handleSelectAllVisible}
                  visibleCount={visibleBills.length}
                />
              </div>
            ) : (
              <div className="bg-gradient-to-t from-white via-white/95 to-transparent px-5 pb-7 pt-6">
                <AddBar onResult={addBill} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* query sheet */}
      <QuerySheet
        open={queryOpen}
        bills={bills}
        initial={query}
        onClose={() => setQueryOpen(false)}
        onApply={(q) => {
          setQuery(q);
          setQueryOpen(false);
        }}
      />

      {/* calc result sheet */}
      {showCalcResult && (
        <CalcResultSheet
          bills={selectedBills}
          onClose={handleCalcClose}
          onBack={handleCalcBack}
        />
      )}

      {/* day detail sheet (rendered below EditModal so editing stacks on top) */}
      <DayDetailSheet
        dayKey={dayKey}
        bills={bills}
        onClose={() => setDayKey(null)}
        onEdit={(b) => setEditing(b)}
        onDelete={handleDelete}
        selectMode={selectMode}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onLongPressBill={handleLongPressBill}
        onSelectAllDay={handleSelectAllDay}
      />

      {/* edit modal */}
      <EditModal bill={editing} onClose={() => setEditing(null)} onConfirm={handleEditConfirm} />

      {/* result preview toast */}
      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-[2px] animate-fade-in"
          onClick={cancelPreview}
        >
          <div
            className="w-full max-w-[420px] rounded-t-3xl bg-white p-6 pb-8 shadow-modal animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-zinc-200" />

            <div className="mb-5 flex items-center gap-2">
              <Sparkles size={18} className="text-expense" />
              <h2 className="text-[17px] font-semibold text-zinc-800">识别结果</h2>
            </div>

            <div
              className={`mb-5 rounded-2xl p-4 transition-colors duration-300 ${
                preview.type === 'expense' ? 'bg-expense-50' : 'bg-income-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={togglePreviewType}
                  aria-label="切换收支类型"
                  className={`group flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors duration-300 active:scale-95 ${
                    preview.type === 'expense'
                      ? 'bg-expense-100 text-expense-600'
                      : 'bg-income-100 text-income-600'
                  }`}
                >
                  <span key={preview.type} className="animate-toggle-pop">
                    {preview.type === 'expense' ? '支出' : '收入'}
                  </span>
                  <ArrowLeftRight
                    size={13}
                    className="opacity-50 transition-transform duration-300 group-hover:rotate-180 group-active:rotate-180"
                  />
                </button>
                <span
                  key={preview.type}
                  className={`text-2xl font-semibold tabular-nums animate-toggle-pop ${
                    preview.type === 'expense' ? 'text-expense' : 'text-income'
                  }`}
                >
                  ¥{preview.amount}
                </span>
              </div>
              <p className="mt-3 text-[14px] text-zinc-600">{preview.note}</p>
            </div>

            {/* entry time picker */}
            <label className="mb-1.5 block text-[12px] font-medium text-zinc-500">录入时间</label>
            <div className="relative mb-5">
              <Clock
                size={16}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                type="datetime-local"
                value={epochToDatetimeLocal(previewTime)}
                onChange={(e) => {
                  const t = datetimeLocalToEpoch(e.target.value);
                  if (t !== null) setPreviewTime(t);
                }}
                className="w-full rounded-2xl border border-zinc-200 bg-white py-3 pl-10 pr-4 text-[15px] tabular-nums text-zinc-800 outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={cancelPreview}
                className="flex-1 rounded-2xl bg-zinc-100 py-3 text-[15px] font-medium text-zinc-600 transition hover:bg-zinc-200 active:scale-95"
              >
                重新输入
              </button>
              <button
                onClick={confirmPreview}
                className={`flex-1 rounded-2xl py-3 text-[15px] font-medium text-white transition active:scale-95 ${
                  preview.type === 'expense'
                    ? 'bg-expense hover:bg-expense-600'
                    : 'bg-income hover:bg-income-600'
                }`}
              >
                <span className="flex items-center justify-center gap-1.5">
                  <Check size={16} />
                  保存
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* transient toast */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-[60] flex justify-center px-5">
          <div
            className={`rounded-full px-4 py-2 text-[13px] font-medium shadow-card animate-slide-down ${
              toast.ok ? 'bg-zinc-900 text-white' : 'bg-expense text-white'
            }`}
          >
            {toast.msg}
          </div>
        </div>
      )}
    </div>
  );
}
