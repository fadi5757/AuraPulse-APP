import { POSITIONS, POSITION_MAP } from '../data/positions';
import { DiagnosticCard, PositionId, PositionStat, SessionRecord } from '../types';
import { formatDuration } from './storage';

export function computePositionStats(sessions: SessionRecord[]): Record<PositionId, PositionStat> {
  const accum: Record<
    PositionId,
    { count: number; totalDuration: number; totalIntensity: number }
  > = {} as Record<PositionId, { count: number; totalDuration: number; totalIntensity: number }>;

  for (const pos of POSITIONS) {
    accum[pos.id] = { count: 0, totalDuration: 0, totalIntensity: 0 };
  }

  for (const session of sessions) {
    for (const seg of session.segments) {
      if (!accum[seg.positionId]) continue;
      accum[seg.positionId].count += 1;
      accum[seg.positionId].totalDuration += seg.durationSeconds;
      accum[seg.positionId].totalIntensity += seg.intensity;
    }
  }

  const stats = {} as Record<PositionId, PositionStat>;
  for (const pos of POSITIONS) {
    const a = accum[pos.id];
    stats[pos.id] = {
      position: pos,
      usageCount: a.count,
      totalDurationSeconds: a.totalDuration,
      avgDurationSeconds: a.count > 0 ? Math.round(a.totalDuration / a.count) : 0,
      avgIntensity: a.count > 0 ? Number((a.totalIntensity / a.count).toFixed(1)) : 0,
    };
  }
  return stats;
}

export function generateDiagnostics(sessions: SessionRecord[]): DiagnosticCard[] {
  if (sessions.length === 0) {
    return [
      {
        id: 'diag-empty',
        category: 'Baseline Calibration',
        title: 'Log Your First Session to Unlock Coaching',
        summary:
          'Once you record at least 1 session with 2 or more positions, AuraPulse computes your endurance anchors, peak-stimulation bottlenecks, and rotation cadence.',
        actionCue: 'Start in Log Session or load sample data from Analytics to preview diagnostics.',
        accent: 'indigo',
      },
    ];
  }

  const statsMap = computePositionStats(sessions);
  const usedStats = Object.values(statsMap).filter((s) => s.usageCount > 0);

  if (usedStats.length === 0) {
    return [];
  }

  const cards: DiagnosticCard[] = [];

  // 1. Shortest-duration / highest-stimulation position analysis
  const byStimulationRisk = [...usedStats].sort((a, b) => {
    // Score favors shorter average duration and higher average intensity
    const aScore = a.avgDurationSeconds - a.avgIntensity * 45;
    const bScore = b.avgDurationSeconds - b.avgIntensity * 45;
    return aScore - bScore;
  });
  const peakStim = byStimulationRisk[0];
  cards.push({
    id: 'diag-peak-stim',
    category: 'Pacing & Stimulation Control',
    title: `High-Arousal Window: ${peakStim.position.name}`,
    summary: `Across ${peakStim.usageCount} logged segment${peakStim.usageCount > 1 ? 's' : ''}, ${peakStim.position.name} averages ${formatDuration(peakStim.avgDurationSeconds)} at ${peakStim.avgIntensity}/5 intensity — your fastest escalation point.`,
    actionCue: `Apply a 3-stroke / 4-second pause cadence or drop depth by 25% after the first 90 seconds. ${peakStim.position.cadenceTip}`,
    accent: 'rose',
  });

  // 2. Longest-endurance style as mid-session "reset pose"
  const byLongest = [...usedStats].sort((a, b) => b.avgDurationSeconds - a.avgDurationSeconds);
  const anchorPose = byLongest[0];
  if (anchorPose && anchorPose.position.id !== peakStim.position.id) {
    cards.push({
      id: 'diag-reset-pose',
      category: 'Endurance Anchor',
      title: `Deploy ${anchorPose.position.name} as a Mid-Session Reset`,
      summary: `${anchorPose.position.name} is your longest-held style at ${formatDuration(anchorPose.avgDurationSeconds)} average hold (${anchorPose.avgIntensity}/5 intensity).`,
      actionCue: `Rotate into ${anchorPose.position.name} immediately after high-intensity intervals for 3–4 minutes with slow nasal exhales to reset arousal below threshold.`,
      accent: 'emerald',
    });
  } else {
    cards.push({
      id: 'diag-reset-fallback',
      category: 'Endurance Anchor',
      title: 'Introduce a Low-Load Reset Style',
      summary: `Your current logs center around ${anchorPose.position.name} (${formatDuration(anchorPose.avgDurationSeconds)} avg). Adding a low-intensity lateral pose balances physical load.`,
      actionCue: 'Pair Spooning or Side Scissor mid-session for 3+ minutes to lower heart rate and prolong overall duration.',
      accent: 'emerald',
    });
  }

  // 3. Multi-position transitions & rotation strategy
  const totalPoses = sessions.reduce((sum, s) => sum + s.segments.length, 0);
  const avgTransitions = Number((totalPoses / sessions.length).toFixed(1));
  const avgSessionSec = Math.round(
    sessions.reduce((sum, s) => sum + s.totalDurationSeconds, 0) / sessions.length
  );

  let rotationTitle = 'Optimal Multi-Pose Wave Strategy';
  let rotationSummary = `You average ${avgTransitions} segments per session (${formatDuration(avgSessionSec)} total duration).`;
  let rotationCue =
    'Maintain a wave cadence: start Moderate (Level 3) → peak High (Level 4–5) → reset Low (Level 2) → finish Strong.';

  if (avgTransitions < 2.5) {
    rotationTitle = 'Expand Mid-Session Position Transitions';
    rotationSummary = `At ${avgTransitions} poses per session, continuous stimulation in fewer angles can compress stamina.`;
    rotationCue =
      'Aim for 3–4 planned transitions per encounter. Each 15-second angle transition acts as a natural arousal reset.';
  } else if (sessions.length >= 2) {
    // Check if intensity climbs monotonically without a reset dip
    const latest = sessions[0];
    const hasResetDip = latest.segments.some((seg, idx) => {
      if (idx === 0) return false;
      return seg.intensity < latest.segments[idx - 1].intensity;
    });
    if (!hasResetDip && latest.segments.length >= 2) {
      rotationTitle = 'Insert a Down-Regulating Dip Between Peaks';
      rotationSummary = `Your latest session (${formatDuration(latest.totalDurationSeconds)}) stayed flat or climbed in intensity across ${latest.segments.length} segments.`;
      rotationCue = `After ${POSITION_MAP[latest.segments[0].positionId]?.name ?? 'opening'}, deliberately step down to a Level 2 pose before your closing segment.`;
    }
  }

  cards.push({
    id: 'diag-rotation',
    category: 'Transition Architecture',
    title: rotationTitle,
    summary: rotationSummary,
    actionCue: rotationCue,
    accent: 'indigo',
  });

  return cards;
}
