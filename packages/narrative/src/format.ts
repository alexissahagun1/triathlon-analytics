import type {
  AnalysisResult,
  CoachAnalysis,
  CoachFlag,
  CoachMetricRow,
  NarrativeAnalysis,
  NarrativeItem,
  NarrativeSection,
} from './types.js';

/**
 * Parse and validate the LLM response into a NarrativeAnalysis or CoachAnalysis.
 * Throws if the response is not valid JSON or doesn't match the schema.
 */
export function parseResponse(raw: string, mode: 'athlete' | 'coach'): AnalysisResult {
  // Strip markdown code fences if present
  let cleaned = raw.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?\s*```$/, '');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`Failed to parse JSON: ${cleaned.slice(0, 200)}...`);
  }

  if (mode === 'coach') {
    const analysis = parsed as CoachAnalysis;
    validateCoachAnalysis(analysis);
    return { ...analysis, mode: 'coach' };
  }

  const analysis = parsed as NarrativeAnalysis;
  validateNarrative(analysis);
  return { ...analysis, mode: 'athlete' };
}

/** @deprecated Use parseResponse(raw, 'athlete') instead */
export function parseNarrativeResponse(raw: string): NarrativeAnalysis {
  return parseResponse(raw, 'athlete') as NarrativeAnalysis;
}

// --- Athlete mode validation ---

function validateNarrative(data: NarrativeAnalysis): void {
  if (!data.summary || typeof data.summary.headline !== 'string') {
    throw new Error('Missing or invalid summary.headline');
  }
  if (!Array.isArray(data.sections) || data.sections.length !== 3) {
    throw new Error(`Expected 3 sections, got ${data.sections?.length}`);
  }

  const expectedIds = ['lo-bueno', 'lo-mejorable', 'lo-peor'];
  for (let i = 0; i < 3; i++) {
    const section = data.sections[i];
    if (section.id !== expectedIds[i]) {
      throw new Error(`Section ${i} should have id "${expectedIds[i]}", got "${section.id}"`);
    }
    validateSection(section);
  }
}

function validateSection(section: NarrativeSection): void {
  if (!Array.isArray(section.items) || section.items.length === 0) {
    throw new Error(`Section "${section.id}" has no items`);
  }
  for (const item of section.items) {
    validateItem(item, section.id);
  }
}

function validateItem(item: NarrativeItem, sectionId: string): void {
  if (!item.id || typeof item.layer1 !== 'string') {
    throw new Error(`Invalid item in section "${sectionId}": missing id or layer1`);
  }
  if (!['positive', 'neutral', 'negative'].includes(item.severity)) {
    throw new Error(`Invalid severity "${item.severity}" in item "${item.id}"`);
  }
  if (typeof item.layer2 !== 'object' || item.layer2 === null) {
    throw new Error(`Invalid layer2 in item "${item.id}": must be an object`);
  }
  if (typeof item.layer3 !== 'string') {
    throw new Error(`Invalid layer3 in item "${item.id}": must be a string`);
  }

  // Verify that all curiosity-trigger data-terms have matching layer2 entries
  const termRegex = /data-term="([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = termRegex.exec(item.layer1)) !== null) {
    const termId = match[1];
    if (!(termId in item.layer2)) {
      throw new Error(
        `Item "${item.id}": layer1 references term "${termId}" but layer2 has no entry for it`,
      );
    }
  }
}

// --- Coach mode validation ---

function validateCoachAnalysis(data: CoachAnalysis): void {
  if (!data.summary || typeof data.summary.headline !== 'string') {
    throw new Error('Missing or invalid summary.headline');
  }
  if (!Array.isArray(data.metrics) || data.metrics.length === 0) {
    throw new Error('Coach analysis must have at least one metric row');
  }
  for (const row of data.metrics) {
    validateMetricRow(row);
  }
  if (!Array.isArray(data.flags) || data.flags.length === 0) {
    throw new Error('Coach analysis must have at least one flag');
  }
  for (const flag of data.flags) {
    validateCoachFlag(flag);
  }
  if (typeof data.tooltips !== 'object' || data.tooltips === null) {
    throw new Error('Coach analysis must have a tooltips object');
  }
}

function validateMetricRow(row: CoachMetricRow): void {
  if (typeof row.category !== 'string' || typeof row.metric !== 'string') {
    throw new Error(`Invalid metric row: missing category or metric`);
  }
  if (typeof row.value !== 'string') {
    throw new Error(`Metric "${row.metric}": value must be a string`);
  }
  if (!['good', 'ok', 'concern', 'bad'].includes(row.rating)) {
    throw new Error(`Invalid rating "${row.rating}" in metric "${row.metric}"`);
  }
}

function validateCoachFlag(flag: CoachFlag): void {
  if (!['red', 'yellow', 'green'].includes(flag.severity)) {
    throw new Error(`Invalid severity "${flag.severity}" in flag for metric "${flag.metric}"`);
  }
  if (typeof flag.metric !== 'string' || typeof flag.message !== 'string') {
    throw new Error(`Invalid flag: metric and message must be strings`);
  }
}
