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

// --- Coach mode (structured metrics table + flags + tooltips) ---

export interface CoachAnalysis {
  mode: 'coach';
  summary: {
    headline: string;
    sport: string;
    date: string;
    quickStats: string;
  };
  metrics: CoachMetricRow[];
  flags: CoachFlag[];
  tooltips: Record<string, string>;
}

export interface CoachMetricRow {
  category: string;
  metric: string;
  value: string;
  rating: 'good' | 'ok' | 'concern' | 'bad';
  note?: string;
}

export interface CoachFlag {
  severity: 'red' | 'yellow' | 'green';
  metric: string;
  message: string;
}

// Union type for both modes
export type AnalysisResult = NarrativeAnalysis | CoachAnalysis;
