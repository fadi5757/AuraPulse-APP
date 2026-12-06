import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Database,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import { POSITION_MAP } from '../data/positions';
import { SessionRecord } from '../types';
import { computePositionStats } from '../utils/diagnostics';
import { formatDuration, formatShortDate } from '../utils/storage';
import { PositionSvg } from './PositionSvg';

interface AnalyticsDashboardProps {
  sessions: SessionRecord[];
  onDeleteSession: (id: string) => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
  onGoToLogger: () => void;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  sessions,
  onDeleteSession,
  onLoadSampleData,
  onClearAllData,
  onGoToLogger,
}) => {
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(
    sessions[0]?.id ?? null
  );
  const [confirmClear, setConfirmClear] = useState(false);

  const metrics = useMemo(() => {
    const totalSessions = sessions.length;
    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        avgDuration: 0,
        longestDuration: 0,
        longestDate: '—',
        topEnduranceName: '—',
        topEnduranceAvg: 0,
        avgPoses: 0,
      };
    }

    const totalSec = sessions.reduce((s, item) => s + item.totalDurationSeconds, 0);
    const totalPoses = sessions.reduce((s, item) => s + item.segments.length, 0);
    const avgDuration = Math.round(totalSec / totalSessions);

    const longestSession = sessions.reduce((best, cur) =>
      cur.totalDurationSeconds > best.totalDurationSeconds ? cur : best
    );

    const statsMap = computePositionStats(sessions);
    const used = Object.values(statsMap).filter((st) => st.usageCount > 0);
    used.sort((a, b) => b.avgDurationSeconds - a.avgDurationSeconds);

    return {
      totalSessions,
      avgDuration,
      longestDuration: longestSession.totalDurationSeconds,
      longestDate: formatShortDate(longestSession.createdAt),
      topEnduranceName: used[0]?.position.name ?? '—',
      topEnduranceAvg: used[0]?.avgDurationSeconds ?? 0,
      avgPoses: Number((totalPoses / totalSessions).toFixed(1)),
    };
  }, [sessions]);

  const sortedStyleBars = useMemo(() => {
    const statsMap = computePositionStats(sessions);
    return Object.values(statsMap)
      .filter((st) => st.usageCount > 0)
      .sort((a, b) => b.avgDurationSeconds - a.avgDurationSeconds);
  }, [sessions]);

  const maxStyleAvg = sortedStyleBars[0]?.avgDurationSeconds || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
            Performance Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Endurance trends, style hold durations, and private session timeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
            <span>Load Sample Data</span>
          </button>

          {confirmClear ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-500 text-xs font-semibold text-white hover:bg-rose-400 transition-colors whitespace-nowrap"
              >
                Confirm Clear All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-800 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={sessions.length === 0}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All Data</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <section aria-label="Key performance metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Total Sessions</p>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-50">
            {metrics.totalSessions}
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
            {metrics.totalSessions > 0 ? `${metrics.avgPoses} avg poses/session` : 'Ready to log'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Avg Encounter Duration</p>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-emerald-400">
            {formatDuration(metrics.avgDuration)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Minutes : Seconds</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Longest Session (PR)</p>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-indigo-400">
            {formatDuration(metrics.longestDuration)}
          </p>
          <p className="mt-1 text-xs text-slate-400 truncate">{metrics.longestDate}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Top Endurance Style</p>
          <p className="mt-2 text-lg sm:text-xl font-bold text-rose-300 truncate">
            {metrics.topEnduranceName}
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
            {metrics.topEnduranceAvg > 0
              ? `Avg hold ${formatDuration(metrics.topEnduranceAvg)}`
              : 'No styles logged'}
          </p>
        </div>
      </section>

      {sessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center">
          <Database className="w-8 h-8 text-slate-500 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-100">No Sessions Recorded Yet</h2>
          <p className="mt-1 text-sm text-slate-400 max-w-md mx-auto">
            Log your first session or load the sample dataset to inspect average hold charts and session timelines.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToLogger}
              className="min-h-[44px] px-5 rounded-xl bg-emerald-500 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
            >
              Log First Session
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="min-h-[44px] px-5 rounded-xl border border-slate-700 bg-slate-900 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors"
            >
              Load Sample Data
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Average Duration by Style Bar Chart */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-slate-100">
                Average Duration by Style
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Sorted longest to shortest average hold time
              </p>
            </div>

            <div className="space-y-4">
              {sortedStyleBars.map((item) => {
                const widthPct = Math.max(
                  8,
                  Math.round((item.avgDurationSeconds / maxStyleAvg) * 100)
                );
                return (
                  <div key={item.position.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-slate-100 truncate">
                          {item.position.name}
                        </span>
                        <span className="text-slate-500 font-mono-tabular shrink-0">
                          {item.usageCount}× · Int {item.avgIntensity}
                        </span>
                      </div>
                      <span className="font-mono-tabular font-semibold text-emerald-400 shrink-0">
                        {formatDuration(item.avgDurationSeconds)}
                      </span>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950 border border-slate-800/80">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-indigo-500 to-rose-500 transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Expandable Recent Session History */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  Recent Session History
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click any entry to inspect its step-by-step position timeline and notes
                </p>
              </div>
              <span className="font-mono-tabular text-xs text-slate-400">
                {sessions.length} total
              </span>
            </div>

            <div className="divide-y divide-slate-800/80">
              {sessions.map((session) => {
                const isExpanded = expandedSessionId === session.id;
                return (
                  <div key={session.id} className="py-3 first:pt-1 last:pb-1">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSessionId(isExpanded ? null : session.id)
                      }
                      aria-expanded={isExpanded}
                      className="w-full flex items-center justify-between gap-3 py-1.5 text-left rounded-lg hover:bg-slate-800/40 px-2 -mx-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                          <span className="text-sm font-semibold text-slate-100">
                            {formatShortDate(session.createdAt)}
                          </span>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span className="text-xs text-slate-400 font-mono-tabular">
                            {session.segments.length} pose
                            {session.segments.length === 1 ? '' : 's'}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-amber-400">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className="w-3.5 h-3.5"
                              fill={star <= session.rating ? 'currentColor' : 'none'}
                            />
                          ))}
                          <span className="ml-1.5 text-xs text-slate-400 font-mono-tabular">
                            {session.rating}/5
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono-tabular text-base font-bold text-emerald-400">
                          {formatDuration(session.totalDurationSeconds)}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="mt-3 rounded-xl bg-slate-950/90 border border-slate-800/80 p-4 space-y-4">
                        {/* Step-by-step Position Timeline */}
                        <div>
                          <p className="text-xs font-medium text-slate-400 mb-2.5">
                            Position Timeline
                          </p>
                          <div className="space-y-2">
                            {session.segments.map((seg, idx) => {
                              const pos = POSITION_MAP[seg.positionId];
                              return (
                                <div
                                  key={seg.id}
                                  className="flex items-center justify-between gap-3 rounded-lg bg-slate-900/70 px-3 py-2 border border-slate-800/60"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <span className="font-mono-tabular text-xs text-slate-500 w-4 shrink-0">
                                      {idx + 1}.
                                    </span>
                                    <div className="w-11 shrink-0">
                                      <PositionSvg
                                        positionId={seg.positionId}
                                        className="w-11 h-7"
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-slate-100 truncate">
                                        {pos?.name ?? seg.positionId}
                                      </p>
                                      <p className="text-[11px] text-slate-400">
                                        Intensity {seg.intensity}/5
                                      </p>
                                    </div>
                                  </div>
                                  <span className="font-mono-tabular text-xs font-semibold text-slate-200 shrink-0">
                                    {formatDuration(seg.durationSeconds)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Private Notes */}
                        {session.notes && (
                          <div>
                            <p className="text-xs font-medium text-slate-400 mb-1">
                              Private Notes
                            </p>
                            <p className="text-xs leading-relaxed text-slate-300">
                              {session.notes}
                            </p>
                          </div>
                        )}

                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => onDeleteSession(session.id)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-rose-500/30 text-xs font-medium text-rose-300 hover:bg-rose-500/15 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Session</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
