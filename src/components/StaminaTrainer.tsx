import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SessionRecord } from '../types';
import { playTrainerChime, triggerHaptic } from '../utils/audio';
import { generateDiagnostics } from '../utils/diagnostics';

interface StaminaTrainerProps {
  sessions: SessionRecord[];
}

type TrainerMode = 'kegel' | 'breathing';

interface PhaseSpec {
  key: string;
  label: string;
  instruction: string;
  durationSec: number;
  chime: 'up' | 'hold' | 'down';
  accent: string;
}

const KEGEL_PHASES: PhaseSpec[] = [
  {
    key: 'squeeze',
    label: 'Squeeze & Hold',
    instruction: 'Lift pelvic floor muscles upward cleanly — avoid holding your breath.',
    durationSec: 5,
    chime: 'up',
    accent: '#10b981',
  },
  {
    key: 'release',
    label: 'Full Release',
    instruction: 'Let the muscle sling drop completely soft and heavy.',
    durationSec: 5,
    chime: 'down',
    accent: '#22d3ee',
  },
];
const KEGEL_REPS = 5;

const BREATH_PHASES: PhaseSpec[] = [
  {
    key: 'inhale',
    label: 'Inhale',
    instruction: 'Slow nasal inhale expanding lower ribs and diaphragm downward.',
    durationSec: 4,
    chime: 'up',
    accent: '#22d3ee',
  },
  {
    key: 'hold',
    label: 'Hold',
    instruction: 'Keep shoulders relaxed and hold gentle ribcage expansion.',
    durationSec: 4,
    chime: 'hold',
    accent: '#6366f1',
  },
  {
    key: 'exhale',
    label: 'Exhale',
    instruction: 'Smooth steady exhale releasing pelvic and jaw tension.',
    durationSec: 4,
    chime: 'down',
    accent: '#10b981',
  },
  {
    key: 'rest',
    label: 'Rest',
    instruction: 'Pause calmly at empty stillness before the next breath.',
    durationSec: 4,
    chime: 'hold',
    accent: '#94a3b8',
  },
];
const BREATH_CYCLES = 4;

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export const StaminaTrainer: React.FC<StaminaTrainerProps> = ({ sessions }) => {
  const diagnostics = useMemo(() => generateDiagnostics(sessions), [sessions]);

  const [mode, setMode] = useState<TrainerMode>('kegel');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  // Elapsed milliseconds within the full session for silky-smooth 60fps animation
  const [elapsedMs, setElapsedMs] = useState(0);

  const phases = mode === 'kegel' ? KEGEL_PHASES : BREATH_PHASES;
  const totalCycles = mode === 'kegel' ? KEGEL_REPS : BREATH_CYCLES;
  const oneCycleMs = phases.reduce((sum, p) => sum + p.durationSec * 1000, 0);
  const totalDurationMs = oneCycleMs * totalCycles;

  const lastStepMarkerRef = useRef<string>('');
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Reset trainer when switching mode
  const handleModeChange = (nextMode: TrainerMode) => {
    setMode(nextMode);
    setIsRunning(false);
    setIsCompleted(false);
    setElapsedMs(0);
    lastStepMarkerRef.current = '';
  };

  // Compute current cycle, phase, and normalized progress (0..1) from elapsedMs
  const trainerState = useMemo(() => {
    const clamped = Math.min(elapsedMs, totalDurationMs);
    const cycleIndex = Math.min(
      totalCycles - 1,
      Math.floor(clamped / oneCycleMs)
    );
    let withinCycle = clamped - cycleIndex * oneCycleMs;
    if (clamped >= totalDurationMs) {
      withinCycle = oneCycleMs;
    }

    let acc = 0;
    let currentPhase = phases[0];
    let phaseIndex = 0;
    let phaseElapsedMs = 0;

    for (let i = 0; i < phases.length; i++) {
      const pMs = phases[i].durationSec * 1000;
      if (withinCycle < acc + pMs || i === phases.length - 1) {
        currentPhase = phases[i];
        phaseIndex = i;
        phaseElapsedMs = Math.min(pMs, Math.max(0, withinCycle - acc));
        break;
      }
      acc += pMs;
    }

    const phaseDurationMs = currentPhase.durationSec * 1000;
    const phaseProgress = Math.min(1, phaseElapsedMs / phaseDurationMs);
    const remainingSec = Math.max(
      1,
      Math.ceil((phaseDurationMs - phaseElapsedMs) / 1000)
    );

    return {
      cycleNumber: cycleIndex + 1,
      phaseIndex,
      currentPhase,
      phaseProgress,
      remainingSec: clamped >= totalDurationMs ? 0 : remainingSec,
    };
  }, [elapsedMs, oneCycleMs, phases, totalCycles, totalDurationMs]);

  useEffect(() => {
    if (!isRunning) return;

    let rafId = 0;
    let prevTime = performance.now();

    const tick = (now: number) => {
      const dt = now - prevTime;
      prevTime = now;

      setElapsedMs((prev) => {
        const next = prev + dt;
        if (next >= totalDurationMs) {
          setIsRunning(false);
          setIsCompleted(true);
          if (soundEnabledRef.current) {
            playTrainerChime('complete');
          }
          triggerHaptic([70, 50, 120]);
          return totalDurationMs;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isRunning, totalDurationMs]);

  // Trigger audio chime & haptic pulse cleanly on phase transition
  useEffect(() => {
    if (!isRunning) return;
    const marker = `${mode}-${trainerState.cycleNumber}-${trainerState.currentPhase.key}`;
    if (lastStepMarkerRef.current !== marker) {
      lastStepMarkerRef.current = marker;
      if (soundEnabled) {
        playTrainerChime(trainerState.currentPhase.chime);
      }
      triggerHaptic(trainerState.currentPhase.key === 'squeeze' || trainerState.currentPhase.key === 'inhale' ? [45] : [25]);
    }
  }, [isRunning, mode, soundEnabled, trainerState.cycleNumber, trainerState.currentPhase]);

  const handleStartPause = () => {
    if (isCompleted) {
      setElapsedMs(0);
      setIsCompleted(false);
      lastStepMarkerRef.current = '';
      setIsRunning(true);
      return;
    }
    setIsRunning((r) => !r);
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsCompleted(false);
    setElapsedMs(0);
    lastStepMarkerRef.current = '';
  };

  // Compute smooth animation parameters for the anatomical SVGs
  // Kegel lift: 0 = resting hammock, 1 = full upward squeeze
  const kegelLift = useMemo(() => {
    if (mode !== 'kegel') return 0;
    if (!isRunning && elapsedMs === 0) return 0.15;
    if (trainerState.currentPhase.key === 'squeeze') {
      // Quick smooth lift in first 30% of squeeze, hold high
      const ramp = Math.min(1, trainerState.phaseProgress / 0.35);
      return easeInOut(ramp);
    }
    // Release: smooth drop down
    const drop = Math.min(1, trainerState.phaseProgress / 0.45);
    return 1 - easeInOut(drop);
  }, [elapsedMs, isRunning, mode, trainerState.currentPhase.key, trainerState.phaseProgress]);

  // Breathing expansion: 0 = empty/exhaled, 1 = full lungs
  const breathExpand = useMemo(() => {
    if (mode !== 'breathing') return 0;
    if (!isRunning && elapsedMs === 0) return 0.25;
    const key = trainerState.currentPhase.key;
    if (key === 'inhale') return easeInOut(trainerState.phaseProgress);
    if (key === 'hold') return 1;
    if (key === 'exhale') return 1 - easeInOut(trainerState.phaseProgress);
    return 0;
  }, [elapsedMs, isRunning, mode, trainerState.currentPhase.key, trainerState.phaseProgress]);

  // Countdown SVG Ring math
  const ringRadius = 74;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCircumference * (1 - (isCompleted ? 1 : trainerState.phaseProgress));

  // Pelvic sling dynamic control points for Kegel SVG
  const slingCenterY = 148 - kegelLift * 24; // lifts upward from 148 -> 124
  const slingThickness = 5 + kegelLift * 2.5;
  const isSqueezing = mode === 'kegel' && trainerState.currentPhase.key === 'squeeze';

  // Lung scale & diaphragm dome for Box Breathing SVG
  const lungScale = 0.86 + breathExpand * 0.2; // 0.86 -> 1.06
  const diaphragmPeakY = 146 + breathExpand * 14; // flattens downward on inhale (146 -> 160)

  return (
    <div className="space-y-8">
      {/* Section 1: Rule-Based AI Diagnostics */}
      <section aria-label="Performance diagnostics" className="space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
            Diagnostics &amp; Stamina Trainer
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Tailored pacing guidance derived directly from your logged intervals, paired with guided neuromuscular control.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {diagnostics.map((card) => {
            const accentColor =
              card.accent === 'emerald'
                ? 'text-emerald-400'
                : card.accent === 'rose'
                ? 'text-rose-400'
                : 'text-indigo-400';

            return (
              <article
                key={card.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5"
              >
                <div>
                  <p className={`text-xs font-semibold ${accentColor}`}>
                    {card.category}
                  </p>
                  <h2 className="mt-1.5 text-base font-semibold text-slate-100 leading-snug">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {card.summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  <p className="text-xs leading-relaxed text-slate-400">
                    <span className="font-semibold text-slate-200">Action cue: </span>
                    {card.actionCue}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Interactive Guided Stamina & Control Trainer */}
      <section
        aria-label="Guided stamina trainer"
        className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-950 p-1 border border-slate-800 w-full sm:w-auto sm:min-w-[340px]">
            <button
              type="button"
              onClick={() => handleModeChange('kegel')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'kegel'
                  ? 'bg-slate-800 text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Pelvic Floor (Kegel)
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('breathing')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'breathing'
                  ? 'bg-slate-800 text-indigo-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              4-4-4-4 Box Breathing
            </button>
          </div>

          {/* Sound Chime Toggle */}
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className={`inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              soundEnabled
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4" />
                <span>Sound Chime On</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" />
                <span>Sound Chime Off</span>
              </>
            )}
          </button>
        </div>

        {/* Side-by-Side Ring + Animated Visual Form Guide */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          {/* Left: Countdown Ring & Controls */}
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-400">
              <span>
                {mode === 'kegel'
                  ? `Rep ${trainerState.cycleNumber} of ${KEGEL_REPS}`
                  : `Cycle ${trainerState.cycleNumber} of ${BREATH_CYCLES}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-slate-300">
                {mode === 'kegel' ? '5s Squeeze / 5s Release' : '4-4-4-4 Cadence'}
              </span>
            </div>

            <div className="relative flex items-center justify-center w-48 h-48">
              <svg
                viewBox="0 0 180 180"
                className="w-full h-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="90"
                  cy="90"
                  r={ringRadius}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="10"
                />
                <circle
                  cx="90"
                  cy="90"
                  r={ringRadius}
                  fill="none"
                  stroke={isCompleted ? '#10b981' : trainerState.currentPhase.accent}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
                {isCompleted ? (
                  <>
                    <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-1" />
                    <span className="text-sm font-semibold text-emerald-300">
                      Set Complete
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      className="text-xs font-semibold tracking-wide"
                      style={{ color: trainerState.currentPhase.accent }}
                    >
                      {trainerState.currentPhase.label}
                    </span>
                    <span className="mt-1 font-mono-tabular text-4xl font-bold text-slate-50">
                      {trainerState.remainingSec}s
                    </span>
                  </>
                )}
              </div>
            </div>

            <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-300 min-h-[36px]">
              {isCompleted
                ? 'Session complete. Notice the calmer baseline heart rate and pelvic relaxation.'
                : trainerState.currentPhase.instruction}
            </p>

            {/* Controls */}
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={handleStartPause}
                className={`min-h-[44px] min-w-[140px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors ${
                  isRunning
                    ? 'border border-amber-500/40 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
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
                    <span>{isCompleted ? 'Repeat Set' : elapsedMs > 0 ? 'Resume' : 'Start Session'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset trainer"
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 px-4 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Right: Animated Visual Form Guide */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  {mode === 'kegel'
                    ? 'Anatomical Pelvic Floor Form Guide'
                    : 'Diaphragm & Lung Expansion Guide'}
                </h3>
                <p className="text-xs text-slate-400">
                  {mode === 'kegel'
                    ? 'Pelvic bowl cross-section showing muscle sling lift'
                    : 'Synchronized thoracic expansion & diaphragm drop'}
                </p>
              </div>
              <span
                className="text-xs font-semibold font-mono-tabular"
                style={{ color: trainerState.currentPhase.accent }}
              >
                {isCompleted ? 'Done' : trainerState.currentPhase.label}
              </span>
            </div>

            <div className="flex items-center justify-center rounded-xl bg-slate-900/50 border border-slate-800/60 py-4 px-2">
              {mode === 'kegel' ? (
                <svg
                  viewBox="0 0 260 190"
                  className="w-full max-w-[300px] h-48"
                  aria-label="Animated pelvic floor cross-section guide"
                >
                  {/* Pelvic Bone Cross-Section (Left & Right Iliac / Pubic Walls) */}
                  <path
                    d="M42 42 C32 70, 38 112, 66 138 L78 148"
                    fill="none"
                    stroke="#475569"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M218 42 C228 70, 222 112, 194 138 L182 148"
                    fill="none"
                    stroke="#475569"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  {/* Upper pelvic rim */}
                  <path
                    d="M44 45 C75 65, 185 65, 216 45"
                    fill="none"
                    stroke="#334155"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />

                  {/* Pelvic Core / Bladder Silhouette (lifts slightly with sling) */}
                  <ellipse
                    cx="130"
                    cy={102 - kegelLift * 10}
                    rx="36"
                    ry="24"
                    fill="#6366f1"
                    fillOpacity={0.12 + kegelLift * 0.14}
                    stroke="#818cf8"
                    strokeOpacity="0.6"
                    strokeWidth="2"
                  />

                  {/* Resting baseline reference dashed arc */}
                  <path
                    d="M78 148 Q130 166 182 148"
                    fill="none"
                    stroke="#334155"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />

                  {/* Animated Pelvic Floor Muscle Sling */}
                  <path
                    d={`M78 148 Q130 ${slingCenterY + 14} 182 148`}
                    fill="none"
                    stroke={isSqueezing ? '#10b981' : '#22d3ee'}
                    strokeWidth={slingThickness}
                    strokeLinecap="round"
                  />

                  {/* Soft tissue fill under sling */}
                  <path
                    d={`M78 148 Q130 ${slingCenterY + 14} 182 148 L182 166 L78 166 Z`}
                    fill={isSqueezing ? '#10b981' : '#22d3ee'}
                    fillOpacity={0.08 + kegelLift * 0.12}
                  />

                  {/* Directional Lift / Release Arrows */}
                  {isSqueezing || kegelLift > 0.5 ? (
                    <g
                      transform={`translate(0, ${-kegelLift * 8})`}
                      stroke="#10b981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    >
                      <path d="M104 166 L104 142 M98 148 L104 142 L110 148" />
                      <path d="M130 170 L130 140 M124 146 L130 140 L136 146" />
                      <path d="M156 166 L156 142 M150 148 L156 142 L162 148" />
                    </g>
                  ) : (
                    <g
                      transform={`translate(0, ${(1 - kegelLift) * 4})`}
                      stroke="#22d3ee"
                      strokeOpacity="0.8"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    >
                      <path d="M104 142 L104 166 M98 160 L104 166 L110 160" />
                      <path d="M130 140 L130 170 M124 164 L130 170 L136 164" />
                      <path d="M156 142 L156 166 M150 160 L156 166 L162 160" />
                    </g>
                  )}

                  {/* Subtle labels inside diagram */}
                  <text
                    x="130"
                    y="105"
                    textAnchor="middle"
                    fill="#cbd5e1"
                    fontSize="10"
                    fontWeight="600"
                  >
                    Pelvic Core
                  </text>
                  <text
                    x="130"
                    y="184"
                    textAnchor="middle"
                    fill={isSqueezing ? '#34d399' : '#67e8f9'}
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {isSqueezing ? 'Lift & Hold Upward' : 'Soften & Drop Down'}
                  </text>
                </svg>
              ) : (
                <svg
                  viewBox="0 0 260 190"
                  className="w-full max-w-[300px] h-48"
                  aria-label="Animated torso and lung breathing expansion guide"
                >
                  {/* Torso silhouette */}
                  <path
                    d="M95 20 L102 36 C78 46, 60 72, 64 118 L70 174 M165 20 L158 36 C182 46, 200 72, 196 118 L190 174"
                    fill="none"
                    stroke="#475569"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {/* Trachea */}
                  <path
                    d="M130 22 L130 58"
                    stroke="#64748b"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Expanding / Contracting Lungs */}
                  <g
                    transform={`translate(130, 96) scale(${lungScale}) translate(-130, -96)`}
                  >
                    {/* Left Lung */}
                    <path
                      d="M124 58 C104 58, 86 80, 84 112 C83 128, 96 136, 122 132 Z"
                      fill="#22d3ee"
                      fillOpacity={0.14 + breathExpand * 0.24}
                      stroke="#22d3ee"
                      strokeWidth="2.4"
                    />
                    {/* Right Lung */}
                    <path
                      d="M136 58 C156 58, 174 80, 176 112 C177 128, 164 136, 138 132 Z"
                      fill="#22d3ee"
                      fillOpacity={0.14 + breathExpand * 0.24}
                      stroke="#22d3ee"
                      strokeWidth="2.4"
                    />
                  </g>

                  {/* Diaphragm Dome (flattens downward as breathExpand -> 1) */}
                  <path
                    d={`M76 152 Q130 ${diaphragmPeakY - 18} 184 152`}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />

                  {/* Airflow arrow indicator */}
                  {trainerState.currentPhase.key === 'inhale' && (
                    <path
                      d="M130 12 L130 34 M124 28 L130 34 L136 28"
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {trainerState.currentPhase.key === 'exhale' && (
                    <path
                      d="M130 34 L130 12 M124 18 L130 12 L136 18"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  <text
                    x="130"
                    y="176"
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {trainerState.currentPhase.key === 'inhale'
                      ? 'Lungs Expand · Diaphragm Drops'
                      : trainerState.currentPhase.key === 'hold'
                      ? 'Steady Expansion Hold'
                      : trainerState.currentPhase.key === 'exhale'
                      ? 'Lungs Contract · Pelvic Release'
                      : 'Calm Resting Pause'}
                  </text>
                </svg>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
