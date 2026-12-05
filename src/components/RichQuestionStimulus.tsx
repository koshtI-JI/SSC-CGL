import React from 'react';
import { BarChart3, BookOpenText, PieChart as PieChartIcon, Table2 } from 'lucide-react';
import {
  computePiePercentagesAndAngles,
  getChartPaletteColor,
  type DiBarChartSpec,
  type DiPieChartSpec,
  type DiTableSpec,
  type DiVisualSpec,
} from '../utils/richQuestionContent';

interface RichQuestionStimulusProps {
  passageTitle?: string;
  passageParagraphs?: string[];
  activeBlankNumber?: number;
  visual?: DiVisualSpec;
  compact?: boolean;
}

function renderHighlightedParagraph(paragraph: string, activeBlankNumber?: number): React.ReactNode {
  if (!activeBlankNumber) return paragraph;
  const regex = /(___\((\d+)\)___)/g;
  const parts = paragraph.split(regex);
  if (parts.length === 1) return paragraph;
  const nodes: React.ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const token = parts[i];
    if (!token) continue;
    const blankMatch = token.match(/^___\((\d+)\)___$/);
    if (blankMatch) {
      const blankNum = Number(blankMatch[1]);
      const isCurrent = blankNum === activeBlankNumber;
      nodes.push(
        <mark
          key={`blank_${i}`}
          className={`inline-block rounded px-1.5 py-0.5 font-mono text-xs font-bold mx-0.5 ${
            isCurrent
              ? 'bg-blue-700 text-white ring-2 ring-blue-300 dark:ring-blue-500'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
          }`}
        >
          ({blankNum})
        </mark>
      );
      // Skip the regex capture group immediately following the matched whole token
      i += 1;
    } else {
      nodes.push(<React.Fragment key={`txt_${i}`}>{token}</React.Fragment>);
    }
  }
  return nodes;
}

const BarChartView: React.FC<{ spec: DiBarChartSpec }> = ({ spec }) => {
  const maxVal = Math.max(
    1,
    ...spec.items.flatMap((it) => it.values.map((v) => Math.max(0, Number(v) || 0)))
  );
  const yCeiling = Math.ceil((maxVal * 1.15) / 50) * 50 || maxVal;
  const svgW = 460;
  const svgH = 225;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const groupW = plotW / Math.max(1, spec.items.length);
  const barCount = Math.max(1, spec.seriesNames.length);
  const barW = Math.min(28, (groupW * 0.68) / barCount);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
          <BarChart3 className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>{spec.title}</span>
        </div>
        {spec.unit && (
          <span className="rounded bg-slate-200/80 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-300">
            Unit: {spec.unit}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[11px]">
        {spec.seriesNames.map((name, idx) => (
          <span key={name} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
            <span
              className="h-2.5 w-2.5 rounded-xs inline-block"
              style={{ backgroundColor: getChartPaletteColor(idx) }}
            />
            <span>{name}</span>
          </span>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        role="img"
        aria-label={spec.title}
        className="w-full h-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d]"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          const tickVal = Math.round(yCeiling * t);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={svgW - padR}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeDasharray={t === 0 ? undefined : '3 3'}
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        {spec.items.map((item, gIdx) => {
          const groupStartX = padL + gIdx * groupW + (groupW - barW * barCount - (barCount - 1) * 4) / 2;
          return (
            <g key={item.label}>
              {item.values.map((val, sIdx) => {
                const safeVal = Math.max(0, Number(val) || 0);
                const h = (safeVal / yCeiling) * plotH;
                const x = groupStartX + sIdx * (barW + 4);
                const y = padT + plotH - h;
                return (
                  <g key={sIdx}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx={3}
                      fill={getChartPaletteColor(sIdx)}
                    />
                    <text
                      x={x + barW / 2}
                      y={Math.max(padT + 9, y - 4)}
                      textAnchor="middle"
                      className="fill-slate-800 dark:fill-slate-200 text-[9px] font-mono font-bold"
                    >
                      {safeVal}
                    </text>
                  </g>
                );
              })}
              <text
                x={padL + gIdx * groupW + groupW / 2}
                y={svgH - 12}
                textAnchor="middle"
                className="fill-slate-700 dark:fill-slate-300 text-[10px] font-mono font-semibold"
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Accessible crisp numeric backup table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-[11px] font-mono">
          <thead className="bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-400">
            <tr>
              <th className="px-2.5 py-1.5">Year / Item</th>
              {spec.seriesNames.map((s) => (
                <th key={s} className="px-2.5 py-1.5">{s}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
            {spec.items.map((it) => (
              <tr key={it.label}>
                <td className="px-2.5 py-1.5 font-semibold">{it.label}</td>
                {it.values.map((v, idx) => (
                  <td key={idx} className="px-2.5 py-1.5">{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const PieChartView: React.FC<{ spec: DiPieChartSpec }> = ({ spec }) => {
  const computed = computePiePercentagesAndAngles(spec.slices);
  const radius = 64;
  const cx = 92;
  const cy = 92;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
          <PieChartIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>{spec.title}</span>
        </div>
        <span className="rounded bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
          {spec.totalLabel}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d] p-3">
        <svg viewBox="0 0 184 184" className="h-44 w-44 shrink-0" role="img" aria-label={spec.title}>
          <g transform={`rotate(-90 ${cx} ${cy})`}>
            {computed.map((slice) => {
              const frac = slice.percent / 100;
              const dashLen = frac * circumference;
              const offset = -cumulativeFraction * circumference;
              cumulativeFraction += frac;
              return (
                <circle
                  key={slice.label}
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth={34}
                  strokeDasharray={`${dashLen} ${circumference}`}
                  strokeDashoffset={offset}
                />
              );
            })}
          </g>
          <text
            x={cx}
            y={cy - 2}
            textAnchor="middle"
            className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-bold"
          >
            100%
          </text>
          <text
            x={cx}
            y={cy + 12}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
          >
            360°
          </text>
        </svg>

        <div className="w-full space-y-1.5 text-xs">
          {computed.map((slice) => (
            <div
              key={slice.label}
              className="flex items-center justify-between gap-2 rounded-md border border-slate-200/70 dark:border-slate-800 px-2.5 py-1"
            >
              <span className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                <span className="h-2.5 w-2.5 rounded-xs shrink-0" style={{ backgroundColor: slice.color }} />
                <span>{slice.label}</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {slice.value}
                {spec.unit || '%'} ({slice.angleDeg}°)
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const TableView: React.FC<{ spec: DiTableSpec }> = ({ spec }) => (
  <div className="space-y-2.5">
    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
      <Table2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
      <span>{spec.title}</span>
    </div>
    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141d]">
      <table className="w-full text-left text-xs font-mono">
        <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
          <tr>
            {spec.headers.map((h) => (
              <th key={h} className="px-3 py-2 font-bold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
          {spec.rows.map((row, rIdx) => (
            <tr key={rIdx}>
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-3 py-2">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export const RichQuestionStimulus: React.FC<RichQuestionStimulusProps> = ({
  passageTitle,
  passageParagraphs,
  activeBlankNumber,
  visual,
  compact = false,
}) => {
  const hasPassage = Boolean(passageParagraphs && passageParagraphs.length > 0);
  if (!hasPassage && !visual) return null;

  return (
    <aside
      aria-label={passageTitle || visual?.title || 'Reference Passage and Data'}
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#111723] ${
        compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'
      }`}
    >
      {hasPassage && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-bold text-slate-900 dark:text-white">
            <BookOpenText className="h-4 w-4 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
            <span>{passageTitle || 'Directions & Reading Passage'}</span>
          </div>
          <div className="space-y-2.5 text-xs sm:text-[13px] leading-relaxed text-slate-800 dark:text-slate-200">
            {passageParagraphs!.map((para, idx) => (
              <p key={idx}>{renderHighlightedParagraph(para, activeBlankNumber)}</p>
            ))}
          </div>
        </div>
      )}

      {visual?.kind === 'bar_chart' && <BarChartView spec={visual} />}
      {visual?.kind === 'pie_chart' && <PieChartView spec={visual} />}
      {visual?.kind === 'table' && <TableView spec={visual} />}
    </aside>
  );
};
