export type BillType = 'expense' | 'income';

export interface Bill {
  id: string;
  type: BillType;
  amount: number;
  note: string;
  createdAt: number; // epoch ms — 录入时间 (entry time), defaults to now, editable
}

export type TypeFilter = 'all' | BillType;

export type QueryMode = 'day' | 'month' | 'year';

export interface BillQuery {
  mode: QueryMode;
  value: string; // day: 'YYYY-MM-DD', month: 'YYYY-MM', year: 'YYYY'
}

export type Period = 'day' | 'week' | 'month' | 'year';

export const PERIODS: Period[] = ['day', 'week', 'month', 'year'];

export const PERIOD_LABELS: Record<Period, string> = {
  day: '今天',
  week: '本周',
  month: '本月',
  year: '本年',
};

export const PERIOD_TAB_LABELS: Record<Period, string> = {
  day: '日',
  week: '周',
  month: '月',
  year: '年',
};

/* ------------------------------------------------------------------ */
/* Typo correction                                                      */
/* ------------------------------------------------------------------ */

// common input typos -> correct forms (max-length first for greedy match)
const TYPO_MAP: [RegExp, string][] = [
  [/午犯/g, '午饭'],
  [/早饭|早犯/g, '早饭'],
  [/晚犯/g, '晚饭'],
  [/宵夜|消夜/g, '宵夜'],
  [/午歺/g, '午餐'],
  [/早歺/g, '早餐'],
  [/晚歺/g, '晚餐'],
  [/打车|打的车/g, '打车'],
  [/地铁|地铁/g, '地铁'],
  [/工姿/g, '工资'],
  [/新水|薪水/g, '薪水'],
  [/咖啡|咖非/g, '咖啡'],
  [/奶茶|奶菜/g, '奶茶'],
  [/电影|电景/g, '电影'],
  [/水果|水课/g, '水果'],
  [/理发|理法/g, '理发'],
  [/外卖|外买/g, '外卖'],
  [/公交通/g, '公交'],
  [/房祖/g, '房租'],
  [/零食/g, '零食'],
  [/饮料|饮聊/g, '饮料'],
];

/**
 * Correct common Chinese typos in free-text input.
 * Also normalizes a few category words so the note reads cleanly.
 */
export function correctTypos(input: string): string {
  let out = input;
  for (const [re, rep] of TYPO_MAP) {
    out = out.replace(re, rep);
  }
  // collapse whitespace
  return out.replace(/\s+/g, ' ').trim();
}

/* ------------------------------------------------------------------ */
/* Text parsing                                                         */
/* ------------------------------------------------------------------ */

const INCOME_KEYWORDS = [
  '工资', '收入', '薪水', '薪金', '奖金', '分红', '理财收益', '利息',
  '报销', '退款', '退款', '收款', '进账', '到账', '转账收入', '红包', '兼职', '稿费',
];

const EXPENSE_KEYWORDS = [
  '支出', '消费', '花费', '花了', '买', '买了', '购物', '吃饭', '餐',
  '午餐', '早餐', '晚餐', '宵夜', '外卖', '打车', '地铁', '公交', '加油',
  '房租', '水电', '电费', '水费', '话费', '网费', '零食', '水果', '饮料',
  '咖啡', '奶茶', '衣服', '鞋', '化妆品', '护肤', '理发', '看电影', '电影',
  '健身', '会员', '充值', '缴费', '医药', '看病', '药', '礼物', '打车费',
];

/**
 * Parse a spoken phrase into a bill. Supports amounts like "25元" / "25块" /
 * "5000". Infers expense vs income from keywords; falls back to expense.
 *
 * Examples:
 *   "午餐支出25元"     -> { type:'expense', amount:25, note:'午餐' }
 *   "工资收入5000"     -> { type:'income',  amount:5000, note:'工资' }
 *   "打车花了三十块"    -> { type:'expense', amount:30, note:'打车' }
 */
export interface ParsedBill {
  type: BillType;
  amount: number;
  note: string;
}

const CN_DIGITS: Record<string, number> = {
  零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5,
  六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 百: 100, 千: 1000, 万: 10000,
};

function parseChineseNumber(text: string): number | null {
  if (!/[零一二三四五六七八九十百千万两]/.test(text)) return null;
  let total = 0;
  let current = 0;
  for (const ch of text) {
    const d = CN_DIGITS[ch];
    if (d === undefined) continue;
    if (d >= 10) {
      // unit char
      if (d === 10000) {
        total = (total + (current === 0 ? 1 : current)) * d;
        current = 0;
      } else {
        current = (current === 0 ? 1 : current) * d;
        total += current;
        current = 0;
      }
    } else {
      current = d;
    }
  }
  total += current;
  return total > 0 ? total : null;
}

function extractAmount(text: string): number | null {
  // 1) arabic numerals before 元/块 (or end of a token)
  const arabicMatch = text.match(/(\d+(?:\.\d+)?)/);
  if (arabicMatch) {
    const n = parseFloat(arabicMatch[1]);
    if (!Number.isNaN(n) && n > 0) return Math.round(n * 100) / 100;
  }
  // 2) chinese numerals immediately before 元/块
  const cnMatch = text.match(/([零一二三四五六七八九十百千万两]+)\s*[元块]/);
  if (cnMatch) {
    const n = parseChineseNumber(cnMatch[1]);
    if (n && n > 0) return n;
  }
  // 3) standalone chinese number
  const cnAny = text.match(/([零一二三四五六七八九十百千万两]+)/);
  if (cnAny) {
    const n = parseChineseNumber(cnAny[1]);
    if (n && n > 0) return n;
  }
  return null;
}

export function parseVoiceText(raw: string): ParsedBill | null {
  const text = correctTypos(raw.trim()).replace(/\s+/g, '');
  if (!text) return null;

  const amount = extractAmount(text);
  if (amount == null) return null;

  const lower = text;
  const isIncome =
    INCOME_KEYWORDS.some((k) => lower.includes(k)) || /收入|工资|薪水|奖金|红包|到账|进账/.test(lower);
  const isExpense =
    EXPENSE_KEYWORDS.some((k) => lower.includes(k)) || /支出|消费|花费|花了|买|购/.test(lower);

  const type: BillType = isIncome && !isExpense ? 'income' : isExpense && !isIncome ? 'expense' : isIncome ? 'income' : 'expense';

  const note = extractNote(text, type, amount);
  return { type, amount, note };
}

function extractNote(text: string, type: BillType, amount: number): string {
  const keywords = type === 'income' ? INCOME_KEYWORDS : EXPENSE_KEYWORDS;
  // pick the keyword that appears earliest as the note seed
  let best: string | null = null;
  let bestIdx = Infinity;
  for (const k of keywords) {
    const idx = text.indexOf(k);
    if (idx >= 0 && idx < bestIdx) {
      bestIdx = idx;
      best = k;
    }
  }
  if (best) {
    // try to grab a short noun phrase around the keyword (up to 4 chars)
    const start = bestIdx;
    let end = start + best.length;
    // extend with trailing chars that look like a noun (chinese, not digits/元块)
    while (end < text.length && end - start < 6 && /[\u4e00-\u9fa5]/.test(text[end]) && !/[元块]/.test(text[end])) {
      // stop if we hit a digit
      if (/\d/.test(text[end])) break;
      end++;
    }
    return text.slice(start, end);
  }
  // fallback: strip amount + units, use the rest (trimmed)
  const stripped = text
    .replace(/\d+(?:\.\d+)?/g, '')
    .replace(/[元块]/g, '')
    .replace(/[零一二三四五六七八九十百千万两]/g, '')
    .replace(/(支出|收入|消费|花费|花了|买了|买|购|工资|薪水)/g, '');
  return stripped.slice(0, 8) || '记账';
}

/* ------------------------------------------------------------------ */
/* Storage + legacy migration                                          */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = 'voice-bills-v1';

// known legacy / alternative keys that older versions may have written to
const LEGACY_KEYS = [
  'voice-bills',
  'bills',
  'accounting-bills',
  'expenses',
  'ledger-bills',
  'bookkeeping-bills',
];

// tolerate alternate field names from older shapes
function pickField<T>(obj: Record<string, unknown>, names: string[]): T | undefined {
  for (const n of names) {
    if (obj[n] !== undefined && obj[n] !== null) return obj[n] as T;
  }
  return undefined;
}

function normalizeBill(raw: unknown): Bill | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;

  const type = pickField<string>(o, ['type', 'kind', 'category']);
  let resolvedType: BillType | undefined;
  if (type === 'expense' || type === 'income') resolvedType = type;
  else if (type === '支出' || type === 'expenditure') resolvedType = 'expense';
  else if (type === '收入' || type === 'revenue') resolvedType = 'income';
  if (!resolvedType) return null;

  const amount = pickField<number>(o, ['amount', 'value', 'price', 'money', 'sum']);
  if (typeof amount !== 'number' || !(amount > 0)) return null;

  const note = pickField<string>(o, ['note', 'notes', 'remark', 'desc', 'description', 'title', 'label', 'content']);
  if (typeof note !== 'string') return null;

  const createdAtRaw = pickField<unknown>(o, ['createdAt', 'created_at', 'time', 'date', 'timestamp', 'ts', 'datetime']);
  let createdAt = Date.now();
  if (typeof createdAtRaw === 'number') createdAt = createdAtRaw;
  else if (typeof createdAtRaw === 'string') {
    const d = new Date(createdAtRaw);
    if (!Number.isNaN(d.getTime())) createdAt = d.getTime();
  }

  const id = pickField<string>(o, ['id', 'uuid', '_id']) ?? genId();

  return {
    id,
    type: resolvedType,
    amount: Math.round(amount * 100) / 100,
    note: note.trim() || '记账',
    createdAt,
  };
}

function readKey(key: string): Bill[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeBill).filter((b): b is Bill => b !== null);
  } catch {
    return [];
  }
}

export interface MigrationResult {
  bills: Bill[];
  migratedCount: number; // bills recovered from legacy keys
}

/**
 * Load canonical bills AND scan legacy storage keys used by previous versions,
 * merging any recovered records in. Migrated data is written back to the
 * canonical key so future loads are fast and legacy keys can be cleared.
 */
export function loadAndMigrateBills(): MigrationResult {
  const canonical = readKey(STORAGE_KEY);
  const seen = new Set(canonical.map((b) => b.id));
  const recovered: Bill[] = [];

  for (const key of LEGACY_KEYS) {
    const legacy = readKey(key);
    if (legacy.length === 0) continue;
    for (const b of legacy) {
      if (!seen.has(b.id)) {
        seen.add(b.id);
        recovered.push(b);
      }
    }
    // clear the legacy key so we don't re-scan it every load
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }

  if (recovered.length > 0) {
    const merged = [...recovered, ...canonical].sort((a, b) => b.createdAt - a.createdAt);
    saveBills(merged);
    return { bills: merged, migratedCount: recovered.length };
  }
  return { bills: canonical, migratedCount: 0 };
}

export function loadBills(): Bill[] {
  return readKey(STORAGE_KEY);
}

export function saveBills(bills: Bill[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bills));
  } catch {
    /* ignore quota errors */
  }
  saveBillsToFile(bills);
}

/* ------------------------------------------------------------------ */
/* File persistence (backed by the local dev server)                    */
/* ------------------------------------------------------------------ */

let fileSaveTimer: number | null = null;

/** Debounced write to data/bills.json via the dev-server middleware. */
export function saveBillsToFile(bills: Bill[]): void {
  if (fileSaveTimer !== null) window.clearTimeout(fileSaveTimer);
  fileSaveTimer = window.setTimeout(() => {
    fileSaveTimer = null;
    fetch('/api/bills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bills),
    }).catch(() => {
      /* server not reachable — localStorage still holds the data */
    });
  }, 400);
}

async function fetchFileBills(): Promise<Bill[] | null> {
  try {
    const res = await fetch('/api/bills', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data)) return null;
    return data.map(normalizeBill).filter((b): b is Bill => b !== null);
  } catch {
    return null;
  }
}

export interface HybridLoadResult extends MigrationResult {
  /** bills that only existed in the file and were merged in */
  fromFile: number;
}

/**
 * Load bills from both the browser storage (incl. legacy migration) and the
 * on-disk file, merged by id. Either side alone is enough to restore history.
 */
export async function loadBillsHybrid(): Promise<HybridLoadResult> {
  const local = loadAndMigrateBills();
  const fileBills = await fetchFileBills();
  if (!fileBills) return { ...local, fromFile: 0 };

  const seen = new Set<string>();
  const merged: Bill[] = [];
  for (const b of [...local.bills, ...fileBills]) {
    if (seen.has(b.id)) continue;
    seen.add(b.id);
    merged.push(b);
  }
  merged.sort((a, b) => b.createdAt - a.createdAt);
  const localIds = new Set(local.bills.map((b) => b.id));
  const fromFile = fileBills.filter((b) => !localIds.has(b.id)).length;
  return { bills: merged, migratedCount: local.migratedCount, fromFile };
}

export function genId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/* ------------------------------------------------------------------ */
/* Period helpers                                                      */
/* ------------------------------------------------------------------ */

export function periodRange(period: Period, ref: Date = new Date()): { start: number; end: number } {
  const now = new Date(ref);
  let start: Date;
  let end: Date;
  if (period === 'day') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  } else if (period === 'week') {
    // week starts Monday
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff);
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
  } else if (period === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  } else {
    start = new Date(now.getFullYear(), 0, 1);
    end = new Date(now.getFullYear() + 1, 0, 1);
  }
  return { start: start.getTime(), end: end.getTime() };
}

export interface PeriodStats {
  totalExpense: number;
  totalIncome: number;
  net: number;
}

export function computeStats(bills: Bill[], period: Period): PeriodStats {
  const { start, end } = periodRange(period);
  let totalExpense = 0;
  let totalIncome = 0;
  for (const b of bills) {
    if (b.createdAt < start || b.createdAt >= end) continue;
    if (b.type === 'expense') totalExpense += b.amount;
    else totalIncome += b.amount;
  }
  return { totalExpense, totalIncome, net: totalIncome - totalExpense };
}

/* ------------------------------------------------------------------ */
/* Grouping for timeline                                               */
/* ------------------------------------------------------------------ */

export interface DayGroup {
  key: string;
  label: string;
  bills: Bill[];
  dayExpense: number;
  dayIncome: number;
}

const DAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function formatDayLabel(ts: number, now: Date = new Date()): string {
  const d = new Date(ts);
  if (isSameDay(d, now)) return '今天';
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (isSameDay(d, yesterday)) return '昨天';
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays < 7) return DAY_LABELS[d.getDay()];
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours().toString().padStart(2, '0');
  const m = d.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

/** Format an epoch ms value for a <input type="datetime-local"> value. */
export function epochToDatetimeLocal(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Parse a datetime-local string back to epoch ms. Returns null if invalid. */
export function datetimeLocalToEpoch(s: string): number | null {
  if (!s) return null;
  const t = new Date(s).getTime();
  return Number.isNaN(t) ? null : t;
}

export function groupByDay(bills: Bill[]): DayGroup[] {
  const sorted = [...bills].sort((a, b) => b.createdAt - a.createdAt);
  const map = new Map<string, DayGroup>();
  const now = new Date();
  for (const b of sorted) {
    const ts = b.createdAt;
    const d = new Date(ts);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    let g = map.get(key);
    if (!g) {
      g = {
        key,
        label: formatDayLabel(ts, now),
        bills: [],
        dayExpense: 0,
        dayIncome: 0,
      };
      map.set(key, g);
    }
    g.bills.push(b);
    if (b.type === 'expense') g.dayExpense += b.amount;
    else g.dayIncome += b.amount;
  }
  return Array.from(map.values());
}

export function formatAmount(n: number): string {
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/* ------------------------------------------------------------------ */
/* Import / Export                                                      */
/* ------------------------------------------------------------------ */

export interface ExportRow {
  type: BillType;
  amount: number;
  note: string;
  createdAt: number;
}

const csvEscape = (val: string | number): string => {
  const s = String(val);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
};

/** Convert bills to CSV text. */
export function billsToCSV(bills: Bill[]): string {
  const header = ['类型', '金额', '备注', '时间'];
  const rows = [...bills]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((b) => [
      csvEscape(b.type === 'expense' ? '支出' : '收入'),
      csvEscape(b.amount),
      csvEscape(b.note),
      csvEscape(new Date(b.createdAt).toISOString()),
    ]);
  return [header, ...rows].map((r) => r.join(',')).join('\n');
}

/** Trigger a browser download of the given text content. */
export function downloadText(filename: string, content: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface ImportResult {
  bills: Bill[];
  count: number;
  error?: string;
}

/** Parse CSV text into bills. Tolerant of header row and basic shape. */
export function csvToBills(csv: string): ImportResult {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length === 0) return { bills: [], count: 0, error: '文件为空' };

  // simple CSV row parser (handles quoted fields)
  const parseLine = (line: string): string[] => {
    const res: string[] = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQ) {
        if (ch === '"') {
          if (line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQ = false;
          }
        } else {
          cur += ch;
        }
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ',') {
          res.push(cur);
          cur = '';
        } else cur += ch;
      }
    }
    res.push(cur);
    return res;
  };

  // detect & skip header
  let startIdx = 0;
  const first = parseLine(lines[0]).map((c) => c.trim());
  if (first.includes('类型') || first.includes('type')) startIdx = 1;

  const bills: Bill[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseLine(lines[i]);
    const [t, a, n, c] = cols.map((x) => (x ?? '').trim());
    const type: BillType = t === '收入' || t === 'income' ? 'income' : 'expense';
    const amount = parseFloat(a);
    const note = n || '导入账单';
    let createdAt: number;
    if (c) {
      const d = new Date(c);
      createdAt = Number.isNaN(d.getTime()) ? Date.now() : d.getTime();
    } else {
      createdAt = Date.now();
    }
    if (Number.isNaN(amount) || amount <= 0) continue;
    bills.push({ id: genId(), type, amount: Math.round(amount * 100) / 100, note, createdAt });
  }

  if (bills.length === 0) return { bills, count: 0, error: '未找到有效账单行' };
  return { bills, count: bills.length };
}

/* ------------------------------------------------------------------ */
/* Day keys + day/month/year queries                                    */
/* ------------------------------------------------------------------ */

/** Stable key for a calendar day. Month is 0-based (matches getMonth()). */
export function dayKeyOf(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

function parseQueryParts(value: string): number[] {
  return value.split('-').map((s) => parseInt(s, 10));
}

/** Local-time range [start, end) covering the queried day / month / year. */
export function queryRange(mode: QueryMode, value: string): { start: number; end: number } {
  const nums = parseQueryParts(value);
  if (mode === 'day') {
    const [y, m, d] = nums;
    return { start: new Date(y, m - 1, d).getTime(), end: new Date(y, m - 1, d + 1).getTime() };
  }
  if (mode === 'month') {
    const [y, m] = nums;
    return { start: new Date(y, m - 1, 1).getTime(), end: new Date(y, m, 1).getTime() };
  }
  const [y] = nums;
  return { start: new Date(y, 0, 1).getTime(), end: new Date(y + 1, 0, 1).getTime() };
}

export function queryLabel(mode: QueryMode, value: string): string {
  const nums = parseQueryParts(value);
  if (mode === 'day') {
    const [y, m, d] = nums;
    const wd = DAY_LABELS[new Date(y, m - 1, d).getDay()];
    return `${y}年${m}月${d}日 ${wd}`;
  }
  if (mode === 'month') return `${nums[0]}年${nums[1]}月`;
  return `${nums[0]}年`;
}

/** 'YYYY-MM-DD' for today in local time (native <input type="date"> format). */
export function todayDateInput(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Title for a day key like '2026-7-26' (0-based month). */
export function dayKeyTitle(key: string): string {
  const [y, m, d] = parseQueryParts(key);
  const wd = DAY_LABELS[new Date(y, m, d).getDay()];
  return `${y}年${m + 1}月${d}日 ${wd}`;
}

export function queryYearsOf(bills: Bill[]): number[] {
  const now = new Date().getFullYear();
  const set = new Set<number>([now]);
  for (const b of bills) set.add(new Date(b.createdAt).getFullYear());
  return Array.from(set).sort((a, b) => b - a);
}
