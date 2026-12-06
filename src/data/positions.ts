import { PositionDefinition, PositionId, SessionRecord } from '../types';

export const POSITIONS: PositionDefinition[] = [
  {
    id: 'missionary',
    name: 'Missionary',
    roleLabel: '♂ Top • ♀ Base',
    intensityLabel: 'Moderate',
    defaultIntensity: 3,
    cadenceTip: 'Use shallow-to-deep 4-count rhythm and brief pelvic floor relaxation breaks.',
  },
  {
    id: 'doggy',
    name: 'Doggy Style',
    roleLabel: '♂ Rear • ♀ Arch',
    intensityLabel: 'High',
    defaultIntensity: 4,
    cadenceTip: 'High stimulation angle — slow stroke cadence (2s in, 2s out) or pause every 45s.',
  },
  {
    id: 'cowgirl',
    name: 'Cowgirl',
    roleLabel: '♀ Top • ♂ Base',
    intensityLabel: 'Moderate',
    defaultIntensity: 3,
    cadenceTip: 'Stay grounded through hips and exhale slowly to maintain steady pelvic control.',
  },
  {
    id: 'reverse_cowgirl',
    name: 'Reverse Cowgirl',
    roleLabel: '♀ Top • ♂ Base',
    intensityLabel: 'High',
    defaultIntensity: 4,
    cadenceTip: 'Strong visual and physical peak — transition into a slower grinding tempo when nearing 7/10 arousal.',
  },
  {
    id: 'spooning',
    name: 'Spooning',
    roleLabel: '♂ Rear • ♀ Front',
    intensityLabel: 'Low',
    defaultIntensity: 2,
    cadenceTip: 'Ideal low-load reset pose to lower heart rate and extend overall session endurance.',
  },
  {
    id: 'seated_lotus',
    name: 'Seated Lotus',
    roleLabel: '♂ Seated • ♀ Lap',
    intensityLabel: 'Moderate',
    defaultIntensity: 3,
    cadenceTip: 'Sync nasal breathing together and favor rhythmic rocking over rapid thrusting.',
  },
  {
    id: 'edge_of_bed',
    name: 'Edge of Bed',
    roleLabel: '♂ Stand • ♀ Recline',
    intensityLabel: 'High',
    defaultIntensity: 4,
    cadenceTip: 'Leverage standing posture for controlled depth; drop pace by 30% during peak intervals.',
  },
  {
    id: 'standing',
    name: 'Standing',
    roleLabel: '♂ Stand • ♀ Stand',
    intensityLabel: 'High',
    defaultIntensity: 5,
    cadenceTip: 'Maximum core and leg demand — keep intervals concise before rotating to a supported pose.',
  },
  {
    id: 'prone_flat',
    name: 'Prone Flat',
    roleLabel: '♂ Top • ♀ Prone',
    intensityLabel: 'High',
    defaultIntensity: 4,
    cadenceTip: 'High-contact compression increases sensitivity; pause movement for 10s when arousal spikes.',
  },
  {
    id: 'side_scissor',
    name: 'Side Scissor',
    roleLabel: '♂ Side • ♀ Side',
    intensityLabel: 'Low',
    defaultIntensity: 2,
    cadenceTip: 'Low-strain lateral alignment ideal for recovery segments and prolonged pacing.',
  },
];

export const POSITION_MAP: Record<PositionId, PositionDefinition> = POSITIONS.reduce(
  (acc, pos) => {
    acc[pos.id] = pos;
    return acc;
  },
  {} as Record<PositionId, PositionDefinition>
);

export function createSampleSessions(): SessionRecord[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  return [
    {
      id: 'sample-session-1',
      createdAt: new Date(now - 1 * day).toISOString(),
      totalDurationSeconds: 1295, // 21:35
      segments: [
        { id: 's1-seg1', positionId: 'missionary', durationSeconds: 320, intensity: 3 },
        { id: 's1-seg2', positionId: 'cowgirl', durationSeconds: 410, intensity: 3 },
        { id: 's1-seg3', positionId: 'spooning', durationSeconds: 345, intensity: 2 },
        { id: 's1-seg4', positionId: 'doggy', durationSeconds: 220, intensity: 4 },
      ],
      rating: 5,
      notes: 'Used Spooning after Cowgirl as a 5-minute reset pose. Kept breathing steady at 4s exhale and finished strong without rushing.',
    },
    {
      id: 'sample-session-2',
      createdAt: new Date(now - 3 * day).toISOString(),
      totalDurationSeconds: 980, // 16:20
      segments: [
        { id: 's2-seg1', positionId: 'seated_lotus', durationSeconds: 310, intensity: 3 },
        { id: 's2-seg2', positionId: 'edge_of_bed', durationSeconds: 265, intensity: 4 },
        { id: 's2-seg3', positionId: 'side_scissor', durationSeconds: 255, intensity: 2 },
        { id: 's2-seg4', positionId: 'prone_flat', durationSeconds: 150, intensity: 4 },
      ],
      rating: 4,
      notes: 'Edge of Bed felt intense early; shifting to Side Scissor immediately settled heart rate.',
    },
    {
      id: 'sample-session-3',
      createdAt: new Date(now - 6 * day).toISOString(),
      totalDurationSeconds: 745, // 12:25
      segments: [
        { id: 's3-seg1', positionId: 'missionary', durationSeconds: 295, intensity: 3 },
        { id: 's3-seg2', positionId: 'reverse_cowgirl', durationSeconds: 215, intensity: 4 },
        { id: 's3-seg3', positionId: 'doggy', durationSeconds: 235, intensity: 5 },
      ],
      rating: 4,
      notes: 'Higher pace throughout. Need to insert a low-intensity pose before switching into high-stimulation finishes.',
    },
  ];
}
