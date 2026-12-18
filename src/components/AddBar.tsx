import { useState } from 'react';
import { Send, X, Sparkles } from 'lucide-react';
import { correctTypos, parseVoiceText, type ParsedBill } from '@/lib/bill';

interface AddBarProps {
  onResult: (parsed: ParsedBill) => void;
}

const EXAMPLES = ['午餐 25 元', '打车 18 块', '工资收入 5000', '咖啡 30'];

export default function AddBar({ onResult }: AddBarProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [showCorrected, setShowCorrected] = useState(false);

  const corrected = text.trim() ? correctTypos(text.trim()) : '';
  const hasCorrection = corrected && corrected !== text.trim();

  const submit = () => {
    const raw = text.trim();
    if (!raw) return;
    const parsed = parseVoiceText(raw);
    if (parsed) {
      setText('');
      setError('');
      setShowCorrected(false);
      onResult(parsed);
    } else {
      setError('没能识别出金额，试试「午餐 25 元」');
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* input row */}
      <div className="w-full max-w-[360px]">
        <div className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2.5 shadow-card transition focus-within:border-zinc-300 focus-within:ring-2 focus-within:ring-zinc-100">
          <Sparkles size={18} className="shrink-0 text-expense" />
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError('');
              setShowCorrected(false);
            }}
            onKeyDown={onKeyDown}
            onFocus={() => setShowCorrected(true)}
            onBlur={() => setTimeout(() => setShowCorrected(false), 150)}
            placeholder="输入一句话记账，如：午餐 25 元"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-zinc-800 outline-none placeholder:text-zinc-300"
          />
          {text && (
            <button
              onClick={() => {
                setText('');
                setError('');
              }}
              aria-label="清空"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-zinc-300 transition hover:bg-zinc-100 hover:text-zinc-500"
            >
              <X size={14} />
            </button>
          )}
          <button
            onClick={submit}
            disabled={!text.trim()}
            aria-label="记账"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-expense text-white transition hover:bg-expense-600 active:scale-90 disabled:opacity-30"
          >
            <Send size={16} />
          </button>
        </div>

        {/* live typo-correction hint */}
        {showCorrected && hasCorrection && (
          <div className="mt-1.5 flex items-center gap-1.5 px-2 text-[11px] text-zinc-400 animate-slide-down">
            <span>已自动修正：</span>
            <span className="text-zinc-600 line-through">{text.trim()}</span>
            <span>→</span>
            <span className="text-income">{corrected}</span>
          </div>
        )}

        {error && (
          <p className="mt-1.5 px-2 text-[11px] text-expense animate-slide-down">{error}</p>
        )}

        {/* example chips when empty */}
        {!text && !error && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => setText(ex)}
                className="rounded-full bg-zinc-50 px-2.5 py-1 text-[11px] text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600"
              >
                {ex}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
