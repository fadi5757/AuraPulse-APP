import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { POSITIONS, POSITION_MAP } from '../data/positions';
import { PositionId, SessionRecord, SessionSegment } from '../types';
import { computePositionStats } from '../utils/diagnostics';
import { formatDuration } from '../utils/storage';
import { PositionSvg } from './PositionSvg';

interface SessionLoggerProps {
  sessions: SessionRecord[];
  onSaveSession: (session: SessionRecord) => void;
}

const INTENSITY_TEXT: Record<number, string> = {
  1: 'Gentle',
  2: 'Steady',
  3: 'Moderate',
  4: 'Vigorous',
  5: 'Peak',
};

const LEVEL_COLOR: Record<string, string> = {
  Low: 'text-emerald-400',
  Moderate: 'text-indigo-400',
  High: 'text-rose-400',
};

export const SessionLogger: React.FC<SessionLoggerProps> = ({
  sessions,
  onSaveSession,
}) => {
  const [selectedPositionId, setSelectedPositionId] = useState<PositionId>('missionary');
  const [intensity, setIntensity] = useState<number>(POSITION_MAP.missionary.defaultIntensity);
  const [loggerMode, setLoggerMode] = useState<'stopwatch' | 'manual'>('stopwatch');

  // Stopwatch state
  const [isRunning, setIsRunning] = useState(false);
  const [segmentSeconds, setSegmentSeconds] = useState(0);

  // Manual entry state
  const [manualMinutes, setManualMinutes] = useState('4');
  const [manualSeconds, setManualSeconds] = useState('30');

  // Recorded segments for current active session
  const [recordedSegments, setRecordedSegments] = useState<SessionSegment[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Save Modal state
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [notes, setNotes] = useState('');
  const [pendingSegmentsForSave, setPendingSegmentsForSave] = useState<SessionSegment[]>([]);

  const noticeTimeoutRef = useRef<number | null>(null);

  const positionStats = useMemo(() => computePositionStats(sessions), [sessions]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSegmentSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  useEffect(() => {
    return () => {
      if (noticeTimeoutRef.current) {
        window.clearTimeout(noticeTimeoutRef.current);
      }
    };
  }, []);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    if (noticeTimeoutRef.current) {
      window.clearTimeout(noticeTimeoutRef.current);
    }
    noticeTimeoutRef.current = window.setTimeout(() => {
      setStatusNotice(null);
    }, 3200);
  };

  const handleSelectPosition = (nextId: PositionId) => {
    if (nextId === selectedPositionId) return;

    // Auto-Interval Recording: if timer has accumulated time and user switches position
    if (loggerMode === 'stopwatch' && segmentSeconds > 0) {
      const prevPos = POSITION_MAP[selectedPositionId];
      const newSeg: SessionSegment = {
        id: `seg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        positionId: selectedPositionId,
        durationSeconds: segmentSeconds,
        intensity,
      };
      setRecordedSegments((prev) => [...prev, newSeg]);
      showNotice(`Auto-saved ${prevPos.name} (${formatDuration(segmentSeconds)})`);
      setSegmentSeconds(0);
    }

    setSelectedPositionId(nextId);
    setIntensity(POSITION_MAP[nextId].defaultIntensity);
  };

  const handleRecordAndSwitch = () => {
    if (segmentSeconds <= 0) return;
    const currentPos = POSITION_MAP[selectedPositionId];
    const newSeg: SessionSegment = {
      id: `seg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      positionId: selectedPositionId,
      durationSeconds: segmentSeconds,
      intensity,
    };
    setRecordedSegments((prev) => [...prev, newSeg]);
    setSegmentSeconds(0);

    // Advance to next position in list to streamline flow
    const idx = POSITIONS.findIndex((p) => p.id === selectedPositionId);
    const nextPos = POSITIONS[(idx + 1) % POSITIONS.length];
    setSelectedPositionId(nextPos.id);
    setIntensity(nextPos.defaultIntensity);
    showNotice(`Saved ${currentPos.name} (${formatDuration(newSeg.durationSeconds)})`);
  };

  const handleResetSegment = () => {
    setIsRunning(false);
    setSegmentSeconds(0);
  };

  const handleAddManualSegment = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(0, parseInt(manualMinutes || '0', 10) || 0);
    const secs = Math.max(0, Math.min(59, parseInt(manualSeconds || '0', 10) || 0));
    const total = mins * 60 + secs;
    if (total <= 0) {
      showNotice('Enter a duration greater than 00:00.');
      return;
    }

    const pos = POSITION_MAP[selectedPositionId];
    const newSeg: SessionSegment = {
      id: `seg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      positionId: selectedPositionId,
      durationSeconds: total,
      intensity,
    };
    setRecordedSegments((prev) => [...prev, newSeg]);
    showNotice(`Added ${pos.name} (${formatDuration(total)})`);
  };

  const handleRemoveSegment = (id: string) => {
    setRecordedSegments((prev) => prev.filter((s) => s.id !== id));
  };

  const recordedTotalSeconds = useMemo(
    () => recordedSegments.reduce((sum, seg) => sum + seg.durationSeconds, 0),
    [recordedSegments]
  );

  const totalSessionElapsed =
    recordedTotalSeconds + (loggerMode === 'stopwatch' ? segmentSeconds : 0);

  const handleOpenFinishModal = () => {
    let finalSegments = [...recordedSegments];
    if (loggerMode === 'stopwatch' && segmentSeconds > 0) {
      finalSegments.push({
        id: `seg-${Date.now()}-final`,
        positionId: selectedPositionId,
        durationSeconds: segmentSeconds,
        intensity,
      });
    }
    if (finalSegments.length === 0) return;

    setIsRunning(false);
    setPendingSegmentsForSave(finalSegments);
    setRating(5);
    setNotes('');
    setIsSaveModalOpen(true);
  };

  const handleConfirmSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingSegmentsForSave.length === 0) return;

    const totalDurationSeconds = pendingSegmentsForSave.reduce(
      (sum, s) => sum + s.durationSeconds,
      0
    );

    const newSession: SessionRecord = {
      id: `session-${Date.now()}`,
      createdAt: new Date().toISOString(),
      totalDurationSeconds,
      segments: pendingSegmentsForSave,
      rating,
      notes: notes.trim(),
    };

    onSaveSession(newSession);
    setRecordedSegments([]);
    setPendingSegmentsForSave([]);
    setSegmentSeconds(0);
    setIsRunning(false);
    setIsSaveModalOpen(false);
    showNotice('Session saved to your private vault.');
  };

  const selectedPosition = POSITION_MAP[selectedPositionId];

  return (
    <div className="space-y-6">
      {/* Top Intro & Legend Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
            Session Logger
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Tap any position to track live intervals or build a manual breakdown.
          </p>
        </div>

        {/* Gender Color Legend */}
        <div className="flex items-center gap-4 text-xs font-medium text-slate-300 shrink-0">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2.5 w-2.5 rounded-full bg-[#22d3ee]" aria-hidden="true" />
            <span className="text-[#22d3ee]">♂ Him</span>
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2.5 w-2.5 rounded-full bg-[#f472b6]" aria-hidden="true" />
            <span className="text-[#f472b6]">♀ Her</span>
          </span>
        </div>
      </div>

      {/* Main 12-column responsive layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 columns: Visual Position Selector + Pace Slider */}
        <section
          aria-label="Position selector"
          className="lg:col-span-7 space-y-5"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {POSITIONS.map((pos) => {
              const isSelected = pos.id === selectedPositionId;
              const stat = positionStats[pos.id];
              const hasAvg = stat && stat.usageCount > 0;

              return (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => handleSelectPosition(pos.id)}
                  className={`group text-left rounded-2xl border p-3.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    isSelected
                      ? 'border-emerald-500/80 bg-slate-900 shadow-lg shadow-emerald-950/30'
                      : 'border-slate-800/90 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-2">
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {pos.name}
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${
                        LEVEL_COLOR[pos.intensityLabel]
                      }`}
                    >
                      {pos.intensityLabel}
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-950/80 border border-slate-800/60 px-2 py-1.5 mb-2.5">
                    <PositionSvg positionId={pos.id} className="w-full h-14" />
                  </div>

                  <div className="flex flex-col gap-0.5 text-[11px]">
                    <span className="text-slate-400 truncate">{pos.roleLabel}</span>
                    <span className="font-mono-tabular text-slate-300">
                      {hasAvg ? `Avg ${formatDuration(stat.avgDurationSeconds)}` : 'No data yet'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Pace / Physical Intensity Slider */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div>
                <label
                  htmlFor="intensity-slider"
                  className="text-sm font-semibold text-slate-100"
                >
                  Pace &amp; Physical Intensity
                </label>
                <p className="text-xs text-slate-400 mt-0.5">
                  Selected: <span className="text-slate-200 font-medium">{selectedPosition.name}</span>
                  {' · '}Defaults to Level {selectedPosition.defaultIntensity}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="font-mono-tabular text-lg font-bold text-emerald-400">
                  {intensity}/5
                </span>
                <p className="text-xs text-slate-400">{INTENSITY_TEXT[intensity]}</p>
              </div>
            </div>

            <input
              id="intensity-slider"
              type="range"
              min={1}
              max={5}
              step={1}
              value={intensity}
              onChange={(e) => setIntensity(Number(e.target.value))}
              className="aura-slider w-full"
            />

            <div className="mt-2 flex justify-between text-[11px] text-slate-500 font-mono-tabular">
              <span>1 Gentle</span>
              <span>2 Steady</span>
              <span>3 Moderate</span>
              <span>4 Vigorous</span>
              <span>5 Peak</span>
            </div>
          </div>
        </section>

        {/* Right 5 columns: Dual-Mode Logger & Active Session Breakdown */}
        <section className="lg:col-span-5 space-y-5">
          {/* Logger Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-950 p-1 border border-slate-800/80 mb-5">
              <button
                type="button"
                onClick={() => setLoggerMode('stopwatch')}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  loggerMode === 'stopwatch'
                    ? 'bg-slate-800 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Live Stopwatch
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setLoggerMode('manual');
                }}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  loggerMode === 'manual'
                    ? 'bg-slate-800 text-indigo-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Manual Entry
              </button>
            </div>

            {statusNotice && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusNotice}</span>
              </div>
            )}

            {loggerMode === 'stopwatch' ? (
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span>Current Segment · {selectedPosition.name}</span>
                  <span className="font-mono-tabular text-slate-300">
                    Total Elapsed {formatDuration(totalSessionElapsed)}
                  </span>
                </div>

                {/* Large Digital Timer */}
                <div className="rounded-2xl border border-slate-800 bg-slate-950 py-6 px-4 text-center">
                  <div className="font-mono-tabular text-5xl sm:text-6xl font-bold tracking-tight text-slate-50">
                    {formatDuration(segmentSeconds)}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {selectedPosition.roleLabel} · Intensity {intensity}/5
                  </p>
                </div>

                {/* Primary Stopwatch Controls */}
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsRunning((r) => !r)}
                    className={`min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                      isRunning
                        ? 'bg-amber-500/20 border border-amber-500/40 text-amber-200 hover:bg-amber-500/30'
                        : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    }`}
                  >
                    {isRunning ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>{segmentSeconds > 0 ? 'Resume' : 'Start'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleRecordAndSwitch}
                    disabled={segmentSeconds === 0}
                    className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 text-xs sm:text-sm font-medium text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    <SkipForward className="w-4 h-4 shrink-0" />
                    <span>Record &amp; Switch</span>
                  </button>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleResetSegment}
                    disabled={segmentSeconds === 0 && !isRunning}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 disabled:opacity-40 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Segment</span>
                  </button>
                  <span className="text-[11px] text-slate-500">
                    Tip: Tap another pose to auto-save
                  </span>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAddManualSegment} className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5">
                  <div className="flex items-center gap-3">
                    <div className="w-14 shrink-0">
                      <PositionSvg positionId={selectedPosition.id} className="w-14 h-9" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-100">
                        {selectedPosition.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        Intensity {intensity}/5 ({INTENSITY_TEXT[intensity]})
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="manual-mins"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Minutes
                    </label>
                    <input
                      id="manual-mins"
                      type="number"
                      min={0}
                      max={180}
                      value={manualMinutes}
                      onChange={(e) => setManualMinutes(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-800 bg-slate-950 px-3.5 text-base font-mono-tabular text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="manual-secs"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Seconds
                    </label>
                    <input
                      id="manual-secs"
                      type="number"
                      min={0}
                      max={59}
                      value={manualSeconds}
                      onChange={(e) => setManualSeconds(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-800 bg-slate-950 px-3.5 text-base font-mono-tabular text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white hover:bg-indigo-400 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Append Segment to Session</span>
                </button>
              </form>
            )}
          </div>

          {/* Active Session Breakdown */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Current Session Breakdown
                </h2>
                <p className="text-xs text-slate-400">
                  {recordedSegments.length} recorded segment
                  {recordedSegments.length === 1 ? '' : 's'}
                </p>
              </div>
              <span className="font-mono-tabular text-sm font-semibold text-emerald-400">
                {formatDuration(totalSessionElapsed)}
              </span>
            </div>

            {recordedSegments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 py-6 px-4 text-center">
                <Clock className="w-5 h-5 text-slate-500 mx-auto mb-2" />
                <p className="text-xs text-slate-400">
                  No segments recorded yet. Start the stopwatch or add a manual segment.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-800/80">
                {recordedSegments.map((seg, index) => {
                  const pos = POSITION_MAP[seg.positionId];
                  return (
                    <li
                      key={seg.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-tabular text-xs text-slate-500 w-4 shrink-0">
                          {index + 1}.
                        </span>
                        <div className="w-12 rounded-lg bg-slate-950 p-1 border border-slate-800/70 shrink-0">
                          <PositionSvg positionId={seg.positionId} className="w-full h-7" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-100 truncate">
                            {pos.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            Intensity {seg.intensity}/5
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-tabular text-sm font-semibold text-slate-200">
                          {formatDuration(seg.durationSeconds)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSegment(seg.id)}
                          aria-label={`Remove ${pos.name} segment`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <button
              type="button"
              onClick={handleOpenFinishModal}
              disabled={recordedSegments.length === 0 && segmentSeconds === 0}
              className="mt-4 w-full min-h-[46px] rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Finish &amp; Save Session
            </button>
          </div>
        </section>
      </div>

      {/* Finish & Save Session Modal */}
      {isSaveModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-session-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="save-session-title" className="text-lg font-semibold text-slate-50">
                  Save Session to Vault
                </h2>
                <p className="mt-0.5 text-xs text-slate-400 font-mono-tabular">
                  {pendingSegmentsForSave.length} segment
                  {pendingSegmentsForSave.length === 1 ? '' : 's'} · Total{' '}
                  {formatDuration(
                    pendingSegmentsForSave.reduce((s, seg) => s + seg.durationSeconds, 0)
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSaveModalOpen(false)}
                aria-label="Close save dialog"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSaveSession} className="mt-5 space-y-5">
              {/* 1-5 Star Rating */}
              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Stamina &amp; Satisfaction Rating
                </span>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((starVal) => {
                    const active = starVal <= rating;
                    return (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setRating(starVal)}
                        aria-label={`Rate ${starVal} out of 5 stars`}
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                          active
                            ? 'border-amber-400/50 bg-amber-400/10 text-amber-400'
                            : 'border-slate-800 bg-slate-950 text-slate-600 hover:text-slate-400'
                        }`}
                      >
                        <Star
                          className="w-5 h-5"
                          fill={active ? 'currentColor' : 'none'}
                        />
                      </button>
                    );
                  })}
                  <span className="ml-2 text-xs font-medium text-slate-300 font-mono-tabular">
                    {rating}/5
                  </span>
                </div>
              </div>

              {/* Private Session Notes */}
              <div>
                <label
                  htmlFor="session-notes"
                  className="block text-xs font-medium text-slate-300 mb-2"
                >
                  Private Session Notes
                </label>
                <textarea
                  id="session-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="How did your pacing, breath control, and transitions feel?"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsSaveModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-800 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-500 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  Save Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
