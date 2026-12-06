export type IntensityLevel = 'Low' | 'Moderate' | 'High';

export type PositionId =
  | 'missionary'
  | 'doggy'
  | 'cowgirl'
  | 'reverse_cowgirl'
  | 'spooning'
  | 'seated_lotus'
  | 'edge_of_bed'
  | 'standing'
  | 'prone_flat'
  | 'side_scissor';

export interface PositionDefinition {
  id: PositionId;
  name: string;
  roleLabel: string;
  intensityLabel: IntensityLevel;
  defaultIntensity: number; // 1 to 5
  cadenceTip: string;
}

export interface SessionSegment {
  id: string;
  positionId: PositionId;
  durationSeconds: number;
  intensity: number; // 1 to 5
}

export interface SessionRecord {
  id: string;
  createdAt: string; // ISO date string
  totalDurationSeconds: number;
  segments: SessionSegment[];
  rating: number; // 1 to 5
  notes: string;
}

export interface VaultPayload {
  email: string | null; // null for guest mode
  passwordHash?: string;
  sessions: SessionRecord[];
  createdAt: string;
}

export type AppTab = 'log' | 'analytics' | 'trainer';

export interface PositionStat {
  position: PositionDefinition;
  usageCount: number;
  totalDurationSeconds: number;
  avgDurationSeconds: number;
  avgIntensity: number;
}

export interface DiagnosticCard {
  id: string;
  category: string;
  title: string;
  summary: string;
  actionCue: string;
  accent: 'emerald' | 'indigo' | 'rose';
}
