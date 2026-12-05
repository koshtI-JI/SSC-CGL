/**
 * Pure XSS-safe Markdown parser & URL validator for Study Topic Reader.
 * NEVER outputs raw HTML, never uses dangerouslySetInnerHTML, and strips/rejects
 * script tags, inline event handlers, and javascript:/data:text/html URLs.
 */

export type SafeMarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'callout'; label: string; text: string };

export function sanitizeNoteText(raw: string): string {
  return String(raw || '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}

export function isSafeExternalPdfUrl(rawUrl: string): { ok: boolean; normalizedUrl?: string; reason?: string } {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { ok: false, reason: 'PDF URL is required.' };
  if (/^(javascript|vbscript|data|file):/i.test(trimmed)) {
    return { ok: false, reason: 'Unsafe URL scheme blocked. Only https:// or http:// URLs are allowed.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, reason: 'Only https:// or http:// PDF URLs are allowed.' };
    }
    return { ok: true, normalizedUrl: parsed.toString() };
  } catch {
    return { ok: false, reason: 'Invalid URL format.' };
  }
}

export function parseSafeMarkdownBlocks(rawMarkdown: string): SafeMarkdownBlock[] {
  const clean = sanitizeNoteText(rawMarkdown).replace(/\r\n/g, '\n');
  if (!clean) return [];

  const lines = clean.split('\n');
  const blocks: SafeMarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }

    // Headings
    const hMatch = /^(#{1,3})\s+(.+)$/.exec(line);
    if (hMatch) {
      blocks.push({
        type: 'heading',
        level: Math.min(3, hMatch[1].length) as 1 | 2 | 3,
        text: hMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // Callout / blockquote (`> Exam Tip: ...`)
    if (line.startsWith('>')) {
      const calloutLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        calloutLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      const joined = calloutLines.join(' ').trim();
      const colonIdx = joined.indexOf(':');
      if (colonIdx > 0 && colonIdx <= 28) {
        blocks.push({
          type: 'callout',
          label: joined.slice(0, colonIdx).trim(),
          text: joined.slice(colonIdx + 1).trim(),
        });
      } else {
        blocks.push({ type: 'callout', label: 'Key Note', text: joined });
      }
      continue;
    }

    // Markdown Table
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])
    ) {
      const splitRow = (rowLine: string) =>
        rowLine
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(line);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s+|>\s?|[-*•]\s+|\d+[.)]\s+)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}
