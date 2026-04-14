// --- Athlete mode (3-layer narrative) ---

export interface NarrativeAnalysis {
  mode: 'athlete';
  summary: {
    headline: string;
    sport: string;
    date: string;
    quickStats: string;
  };
  sections: NarrativeSection[];
}

export interface NarrativeSection {
  id: string;
  title: string;
  icon: string;
  items: NarrativeItem[];
}

export interface NarrativeItem {
  id: string;
  layer1: string;
  layer2: Record<string, string>;
  layer3: string;
  severity: 'positive' | 'neutral' | 'negative';
  metric?: string;
}

// --- Coach mode (structured flags/alerts) ---

export type FlagSeverity = 'green' | 'yellow' | 'red';

export interface CoachAnalysis {
  mode: 'coach';
  summary: {
    headline: string;
    sport: string;
    date: string;
    quickStats: string;
  };
  flags: CoachFlag[];
}

export interface CoachFlag {
  id: string;
  metric: string;
  label: string;
  value: string;
  severity: FlagSeverity;
  tooltip: string;
  detail: string;
}

// Union type for both modes
export type AnalysisResult = NarrativeAnalysis | CoachAnalysis;
