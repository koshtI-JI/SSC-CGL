export interface DiBarSeriesItem {
  label: string;
  values: number[];
}

export interface DiBarChartSpec {
  kind: 'bar_chart';
  title: string;
  unit?: string;
  seriesNames: string[];
  items: DiBarSeriesItem[];
}

export interface DiPieSlice {
  label: string;
  value: number;
  color?: string;
}

export interface DiPieChartSpec {
  kind: 'pie_chart';
  title: string;
  totalLabel: string;
  unit?: string;
  slices: DiPieSlice[];
}

export interface DiTableSpec {
  kind: 'table';
  title: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}

export type DiVisualSpec = DiBarChartSpec | DiPieChartSpec | DiTableSpec;

export interface ParsedRichQuestionContent {
  passageTitle?: string;
  passageParagraphs?: string[];
  activeBlankNumber?: number;
  visual?: DiVisualSpec;
  cleanQuestionText: string;
}

const CHART_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

export function getChartPaletteColor(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length];
}

export function computePiePercentagesAndAngles(
  slices: DiPieSlice[]
): Array<DiPieSlice & { percent: number; angleDeg: number; color: string }> {
  const total = slices.reduce((acc, s) => acc + Math.max(0, Number(s.value) || 0), 0);
  const safeTotal = total > 0 ? total : 1;
  return slices.map((s, idx) => {
    const val = Math.max(0, Number(s.value) || 0);
    const ratio = val / safeTotal;
    return {
      ...s,
      percent: Math.round(ratio * 1000) / 10,
      angleDeg: Math.round(ratio * 3600) / 10,
      color: s.color || getChartPaletteColor(idx),
    };
  });
}

/**
 * Extracts optional inline `[PASSAGE title="..."]...[/PASSAGE]` and `[DI_JSON]...[/DI_JSON]`
 * blocks from a question stem, returning cleaned display text for the right-hand MCQ pane.
 * Fails gracefully to plain stem text if tags are absent or malformed.
 */
export function parseInlineRichQuestionMarkup(rawText: string): ParsedRichQuestionContent {
  let clean = (rawText || '').trim();
  let passageTitle: string | undefined;
  let passageParagraphs: string[] | undefined;
  let visual: DiVisualSpec | undefined;

  const passageMatch = clean.match(/\[PASSAGE(?:\s+title="([^"]*)")?\]([\s\S]*?)\[\/PASSAGE\]/i);
  if (passageMatch) {
    passageTitle = passageMatch[1]?.trim() || 'Reading Passage';
    const body = passageMatch[2].trim();
    passageParagraphs = body
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    clean = clean.replace(passageMatch[0], '').trim();
  }

  const diMatch = clean.match(/\[DI_JSON\]([\s\S]*?)\[\/DI_JSON\]/i);
  if (diMatch) {
    try {
      const parsed = JSON.parse(diMatch[1].trim()) as DiVisualSpec;
      if (parsed && typeof parsed === 'object' && 'kind' in parsed) {
        if (parsed.kind === 'bar_chart' && Array.isArray(parsed.items)) {
          visual = parsed;
        } else if (parsed.kind === 'pie_chart' && Array.isArray(parsed.slices)) {
          visual = parsed;
        } else if (parsed.kind === 'table' && Array.isArray(parsed.headers) && Array.isArray(parsed.rows)) {
          visual = parsed;
        }
      }
    } catch {
      // Keep plain question text cleanly
    }
    clean = clean.replace(diMatch[0], '').trim();
  }

  return {
    passageTitle,
    passageParagraphs,
    visual,
    cleanQuestionText: clean,
  };
}
