import React, { useEffect, useState } from 'react';
import { Delete, Dumbbell, Unlock } from 'lucide-react';

interface QuickLockOverlayProps {
  isLocked: boolean;
  onUnlock: () => void;
}

const REQUIRED_PIN = '1234';

export const QuickLockOverlay: React.FC<QuickLockOverlayProps> = ({ isLocked, onUnlock }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [stretchSeconds, setStretchSeconds] = useState(45);

  useEffect(() => {
    if (!isLocked) {
      setPin('');
      setError(false);
      return;
    }
    const interval = setInterval(() => {
      setStretchSeconds((prev) => (prev <= 1 ? 45 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [isLocked]);

  useEffect(() => {
    if (!isLocked) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        setPin((p) => p.slice(0, -1));
        setError(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  if (!isLocked) return null;

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError(false);
    if (next.length === 4) {
      if (next === REQUIRED_PIN) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => {
          setPin('');
          setError(false);
        }, 550);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-950 p-6 text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Wellness and Fitness Timer"
    >
      <div className="w-full max-w-sm rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        {/* Disguised neutral fitness header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-slate-100">
                Wellness &amp; Fitness Timer
              </h1>
              <p className="text-xs text-slate-400">Daily Mobility &amp; Hydration</p>
            </div>
          </div>
          <span className="font-mono-tabular text-lg font-semibold text-emerald-400">
            00:{String(stretchSeconds).padStart(2, '0')}
          </span>
        </div>

        {/* PIN indicators */}
        <div className="mt-6 text-center">
          <p className="text-xs font-medium text-slate-400">
            Enter PIN (1234) to resume session
          </p>
          <div className="mt-3 flex items-center justify-center gap-3">
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full border transition-all ${
                    error
                      ? 'border-rose-400 bg-rose-500'
                      : filled
                      ? 'border-emerald-400 bg-emerald-400'
                      : 'border-slate-700 bg-slate-950'
                  }`}
                />
              );
            })}
          </div>
          {error && (
            <p className="mt-2 text-xs text-rose-400">Incorrect PIN. Try 1234.</p>
          )}
        </div>

        {/* Numeric keypad */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="min-h-[48px] rounded-xl border border-slate-800 bg-slate-950 text-base font-semibold text-slate-100 hover:bg-slate-800 active:scale-[0.97] transition-all font-mono-tabular"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="min-h-[48px] rounded-xl border border-slate-800 bg-slate-950 text-base font-semibold text-slate-100 hover:bg-slate-800 active:scale-[0.97] transition-all font-mono-tabular"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => {
              setPin((p) => p.slice(0, -1));
              setError(false);
            }}
            aria-label="Delete digit"
            className="min-h-[48px] flex items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
          >
            <Delete className="w-4 h-4" />
          </button>
        </div>

        {/* One-tap unlock button */}
        <button
          type="button"
          onClick={onUnlock}
          className="mt-5 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition-colors"
        >
          <Unlock className="w-3.5 h-3.5" />
          <span>One-Tap Unlock</span>
        </button>
      </div>
    </div>
  );
};
