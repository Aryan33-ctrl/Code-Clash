import { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_LABELS = ['M', '', 'W', '', 'F', '', ''];

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(date) {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function getIntensityLevel(count) {
  if (!count || count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count === 3) return 3;
  return 4;
}

const LEVEL_CLASSES = [
  'bg-surface-200/70 border-surface-300/40 hover:border-ink-dim',
  'bg-cyan/25 border-cyan/40 hover:border-cyan/70',
  'bg-cyan/50 border-cyan/60 hover:border-cyan',
  'bg-cyan/80 border-cyan/85 shadow-[0_0_6px_rgba(0,240,255,0.28)] hover:border-cyan-soft',
  'bg-cyan border-cyan-soft shadow-[0_0_8px_rgba(0,240,255,0.5)] hover:border-white',
];

/**
 * Build a rolling 365-day matrix split into two consecutive half-year strips
 * so all 365 days remain legible inside the compact right-hand dashboard column.
 */
export function buildHeatmapData(history = [], endDate = new Date()) {
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  const start = new Date(end);
  start.setDate(end.getDate() - 364);

  const byDay = new Map();
  for (const match of history) {
    const rawDate = match?.finishedAt || match?.createdAt;
    if (!rawDate) continue;
    const parsed = new Date(rawDate);
    if (Number.isNaN(parsed.getTime())) continue;
    const localDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    if (localDay < start || localDay > end) continue;

    const key = toDateKey(localDay);
    const prev = byDay.get(key) || { count: 0, solved: 0, wins: 0 };
    byDay.set(key, {
      count: prev.count + 1,
      solved: prev.solved + (match.problemsSolved || 0),
      wins: prev.wins + (match.rank === 1 ? 1 : 0),
    });
  }

  // Monday-first index (Mon = 0 ... Sun = 6)
  const startWeekday = (start.getDay() + 6) % 7;
  const cells = [];

  for (let i = 0; i < startWeekday; i += 1) {
    cells.push(null);
  }

  let totalMatches = 0;
  let activeDays = 0;
  let runningStreak = 0;
  let maxWindowStreak = 0;

  for (let offset = 0; offset < 365; offset += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + offset);
    const key = toDateKey(date);
    const entry = byDay.get(key) || { count: 0, solved: 0, wins: 0 };

    if (entry.count > 0) {
      totalMatches += entry.count;
      activeDays += 1;
      runningStreak += 1;
      if (runningStreak > maxWindowStreak) maxWindowStreak = runningStreak;
    } else {
      runningStreak = 0;
    }

    cells.push({
      key,
      date,
      label: formatReadableDate(date),
      count: entry.count,
      solved: entry.solved,
      wins: entry.wins,
      level: getIntensityLevel(entry.count),
    });
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  const splitIndex = Math.ceil(weeks.length / 2);
  const strips = [weeks.slice(0, splitIndex), weeks.slice(splitIndex)];
  const maxCols = Math.max(strips[0].length, strips[1].length);

  const monthMarkers = strips.map((strip) => {
    const markers = Array(strip.length).fill('');
    let lastLabelCol = -4;
    let prevMonth = -1;

    strip.forEach((week, colIdx) => {
      const firstValid = week.find(Boolean);
      if (!firstValid) return;
      const month = firstValid.date.getMonth();
      const isMonthStart = week.some((d) => d && d.date.getDate() <= 7);

      if ((colIdx === 0 || (month !== prevMonth && isMonthStart)) && colIdx - lastLabelCol >= 3) {
        markers[colIdx] = MONTH_NAMES[month];
        lastLabelCol = colIdx;
      }
      prevMonth = month;
    });

    return markers;
  });

  return {
    strips,
    monthMarkers,
    maxCols,
    totalMatches,
    activeDays,
    maxWindowStreak,
  };
}

export default function ContributionHeatmap({
  history = [],
  bestStreak = 0,
  loading = false,
  error = '',
  endDate,
}) {
  const [hoveredCell, setHoveredCell] = useState(null);

  const data = useMemo(
    () => buildHeatmapData(history, endDate || new Date()),
    [history, endDate]
  );

  const displayStreak = Math.max(bestStreak || 0, data.maxWindowStreak);

  return (
    <div className="hud-panel p-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-cyan" />
          <h2 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
            Activity Matrix
          </h2>
        </div>
        <span className="rounded border border-cyan/25 bg-cyan/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan">
          365 Days
        </span>
      </div>

      {/* Compact Stats Row */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-surface-300/60 bg-surface/70 px-2.5 py-1.5">
          <p className="font-hud text-[10px] font-semibold uppercase tracking-wider text-ink-dim">
            Matches
          </p>
          <p className="font-mono text-sm font-bold text-white">
            {loading ? '…' : error ? '—' : data.totalMatches}
          </p>
        </div>
        <div className="rounded-lg border border-surface-300/60 bg-surface/70 px-2.5 py-1.5">
          <p className="font-hud text-[10px] font-semibold uppercase tracking-wider text-ink-dim">
            Active Days
          </p>
          <p className="font-mono text-sm font-bold text-cyan">
            {loading ? '…' : error ? '—' : data.activeDays}
          </p>
        </div>
        <div className="rounded-lg border border-surface-300/60 bg-surface/70 px-2.5 py-1.5">
          <p className="font-hud text-[10px] font-semibold uppercase tracking-wider text-ink-dim">
            Best Streak
          </p>
          <p className="font-mono text-sm font-bold text-accent">
            {loading ? '…' : `${displayStreak}d`}
          </p>
        </div>
      </div>

      {/* 365-Day Split Grid */}
      {loading ? (
        <div className="mt-3.5 space-y-2.5">
          <div className="skeleton h-20" />
          <div className="skeleton h-20" />
        </div>
      ) : error ? (
        <p role="alert" className="mt-4 text-xs text-danger-soft">
          {error}
        </p>
      ) : (
        <div className="mt-3.5 space-y-2.5">
          {data.strips.map((strip, stripIdx) => (
            <div key={stripIdx} className="select-none">
              {/* Month labels aligned to columns */}
              <div className="mb-1 flex items-center gap-1.5">
                <span className="w-3 shrink-0" aria-hidden="true" />
                <div
                  className="grid flex-1 gap-[2px] xl:gap-[3px]"
                  style={{ gridTemplateColumns: `repeat(${data.maxCols}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: data.maxCols }).map((_, colIdx) => (
                    <span
                      key={colIdx}
                      className="overflow-visible whitespace-nowrap font-mono text-[9px] leading-none text-ink-dim"
                    >
                      {data.monthMarkers[stripIdx][colIdx] || ''}
                    </span>
                  ))}
                </div>
              </div>

              {/* Weekday labels + 7-row week columns */}
              <div className="flex items-stretch gap-1.5">
                <div className="grid w-3 shrink-0 grid-rows-7 gap-[2px] xl:gap-[3px]">
                  {WEEKDAY_LABELS.map((lbl, rowIdx) => (
                    <span
                      key={rowIdx}
                      className="flex items-center justify-end font-mono text-[9px] leading-none text-ink-dim"
                    >
                      {lbl}
                    </span>
                  ))}
                </div>

                <div
                  className="grid flex-1 gap-[2px] xl:gap-[3px]"
                  style={{ gridTemplateColumns: `repeat(${data.maxCols}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: data.maxCols }).map((_, colIdx) => {
                    const week = strip[colIdx];
                    if (!week) {
                      return <div key={colIdx} aria-hidden="true" />;
                    }
                    return (
                      <div key={colIdx} className="grid grid-rows-7 gap-[2px] xl:gap-[3px]">
                        {week.map((cell, rowIdx) =>
                          cell ? (
                            <button
                              key={cell.key}
                              type="button"
                              onMouseEnter={() => setHoveredCell(cell)}
                              onMouseLeave={() => setHoveredCell(null)}
                              onFocus={() => setHoveredCell(cell)}
                              onBlur={() => setHoveredCell(null)}
                              title={`${cell.label}: ${cell.count} ${
                                cell.count === 1 ? 'match' : 'matches'
                              }`}
                              aria-label={`${cell.label}: ${cell.count} ${
                                cell.count === 1 ? 'match' : 'matches'
                              }`}
                              className={`aspect-square w-full rounded-[2px] border transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan ${
                                LEVEL_CLASSES[cell.level]
                              }`}
                            />
                          ) : (
                            <span
                              key={`empty-${colIdx}-${rowIdx}`}
                              className="aspect-square w-full"
                              aria-hidden="true"
                            />
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer: Live Readout + Intensity Legend */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-surface-300/50 pt-2.5 text-[10px]">
        <span className="truncate font-mono text-ink-muted">
          {hoveredCell ? (
            <>
              <span className="text-white">{hoveredCell.label}</span>
              {' · '}
              <span className="text-cyan">
                {hoveredCell.count} {hoveredCell.count === 1 ? 'match' : 'matches'}
              </span>
              {hoveredCell.solved > 0 ? ` · ${hoveredCell.solved} solved` : ''}
            </>
          ) : (
            <span className="text-ink-dim">Hover a cell for daily stats</span>
          )}
        </span>

        <div className="flex shrink-0 items-center gap-1 font-mono text-ink-dim">
          <span>Less</span>
          {LEVEL_CLASSES.map((cls, idx) => (
            <span
              key={idx}
              className={`h-2 w-2 rounded-[2px] border ${cls.split(' hover:')[0]}`}
              aria-hidden="true"
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
