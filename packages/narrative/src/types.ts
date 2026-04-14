export interface NarrativeAnalysis {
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
