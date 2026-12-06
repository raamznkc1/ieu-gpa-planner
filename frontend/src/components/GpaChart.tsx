import { formatDecimal, t as tr } from '../i18n';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { formatGpa, type SemesterGpa } from '../types';

export type SeriesKey = 'cumulativeGpa' | 'termGpa';

interface Props {
  terms: SemesterGpa[];
  /** Gösterilecek seriler (varsayılan ikisi). Tek seride lejant yoktur; başlık seriyi söyler. */
  series?: SeriesKey[];
}

const ALL_SERIES: { key: SeriesKey; name: string; color: string }[] = [
  { key: 'cumulativeGpa', name: 'GNO', color: 'var(--series-gno)' },
  { key: 'termGpa', name: 'DNO', color: 'var(--series-dno)' },
];

const HEIGHT = 240;
const M = { top: 14, right: 78, bottom: 30, left: 34 };
const TOOLTIP_W = 128;

/**
 * Dikey eksen: 4'te biter, verinin altındaki ilk tam sayıdan başlar (değer tam sayıya 0,3'ten yakınsa bir
 * altından), böylece küçük değişimler görünür. Ör. en düşük 2,91 → 2–4, 3,05 → 2–4, 0,8 → 0–4.
 */
export function yDomain(values: number[]): number[] {
  const min = Math.min(...values);
  const floor = Math.floor(min);
  const low = Math.max(0, Math.min(3, min - floor < 0.3 ? floor - 1 : floor));
  return Array.from({ length: 4 - low + 1 }, (_, i) => low + i);
}

/** Grafikte gösterilecek dönemler: ilk notlu dönemden son notlu döneme kadar (aradaki notsuzlar boşluk olur). */
export function chartTerms(terms: SemesterGpa[]): SemesterGpa[] {
  const graded = terms.filter((t) => t.termGpa != null);
  if (graded.length === 0) return [];
  const first = graded[0].semester;
  const last = graded[graded.length - 1].semester;
  return terms.filter((t) => t.semester >= first && t.semester <= last);
}

/** Dönemlere göre DNO ve GNO çizgi grafiği (bağımlılıksız SVG). */
export function GpaChart({ terms, series: shown = ['cumulativeGpa', 'termGpa'] }: Props) {
  const data = chartTerms(terms);
  const SERIES = ALL_SERIES.filter((s) => shown.includes(s.key));
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (data.length === 0) return null;

  const plotW = width - M.left - M.right;
  const plotH = HEIGHT - M.top - M.bottom;
  const x = (i: number) => M.left + (data.length === 1 ? plotW / 2 : (i * plotW) / (data.length - 1));
  const ticks = yDomain(SERIES.flatMap((s) => data.flatMap((t) => (t[s.key] == null ? [] : [t[s.key]!]))));
  const y = (v: number) => M.top + plotH - ((v - ticks[0]) / (4 - ticks[0])) * plotH;

  /** Ardışık notlu noktaları ayrı çizgi parçalarına böler (notsuz dönemde çizgi kesilir). */
  function segments(key: SeriesKey): string[] {
    const out: string[] = [];
    let current: string[] = [];
    data.forEach((t, i) => {
      const v = t[key];
      if (v == null) {
        if (current.length) out.push(current.join(' '));
        current = [];
      } else {
        current.push(`${current.length ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`);
      }
    });
    if (current.length) out.push(current.join(' '));
    return out;
  }

  // Çizgi sonu etiketleri: son notlu değer; birbirine çok yakınsa dikeyde ayrılır
  const ends = SERIES.map((s) => {
    const last = [...data.keys()].reverse().find((i) => data[i][s.key] != null)!;
    return { ...s, i: last, value: data[last][s.key]!, ly: y(data[last][s.key]!) };
  });
  if (ends.length === 2 && Math.abs(ends[0].ly - ends[1].ly) < 16) {
    const upper = ends[0].ly <= ends[1].ly ? ends[0] : ends[1];
    const lower = upper === ends[0] ? ends[1] : ends[0];
    const mid = (upper.ly + lower.ly) / 2;
    upper.ly = mid - 8;
    lower.ly = mid + 8;
  }

  function onPointerMove(e: PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * plotW;
    const i = data.length === 1 ? 0 : Math.round((px / plotW) * (data.length - 1));
    setActive(Math.min(data.length - 1, Math.max(0, i)));
  }

  function onKeyDown(e: KeyboardEvent<SVGSVGElement>) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const step = e.key === 'ArrowRight' ? 1 : -1;
      setActive((a) => Math.min(data.length - 1, Math.max(0, (a ?? (step > 0 ? -1 : data.length)) + step)));
    } else if (e.key === 'Escape') {
      setActive(null);
    }
  }

  const activeTerm = active != null ? data[active] : null;
  // İpucu noktanın yanında durur, üstünü örtmez: sol yarıda sağa, sağ yarıda sola
  const tooltipLeft =
    active == null ? 0 : x(active) < width / 2 ? x(active) + 14 : Math.max(0, x(active) - 14 - TOOLTIP_W);

  return (
    <div className="viz-root">
      <div
        className={`mb-2 flex-wrap items-center gap-x-4 gap-y-1 text-sm ${SERIES.length > 1 ? 'flex' : 'hidden'}`}
        aria-hidden="true"
      >
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <svg width="18" height="8">
              <line x1="1" y1="4" x2="17" y2="4" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span className="text-slate-700 dark:text-slate-300">
              {tr(s.name)}{' '}
              <span className="muted">· {s.key === 'termGpa' ? tr('dönem ortalaması') : tr('o döneme kadarki genel')}</span>
            </span>
          </span>
        ))}
      </div>

      <div ref={wrapRef} className="relative">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          tabIndex={0}
          aria-label={tr('Dönemlere göre {series} grafiği. {ends}. Değerler için sağ/sol ok tuşları.', {
            series: SERIES.map((s) => tr(s.name)).join(tr(' ve ')),
            ends: ends.map((e) => tr('Son {name} {value}', { name: tr(e.name), value: formatGpa(e.value) })).join(', '),
          })}
          className="block max-w-full rounded-lg focus-visible:outline-2"
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
        >
          {/* yatay ızgara ve y ekseni */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke="var(--viz-grid)" strokeWidth="1" />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--viz-text-2)">
                {formatDecimal(t, 1)}
              </text>
            </g>
          ))}
          {/* x ekseni: dönem numaraları */}
          {data.map((t, i) => (
            <text
              key={t.semester}
              x={x(i)}
              y={HEIGHT - M.bottom + 18}
              textAnchor="middle"
              fontSize="11"
              fill="var(--viz-text-2)"
            >
              {t.semester}.
            </text>
          ))}

          {/* imleç çizgisi */}
          {active != null && (
            <line
              x1={x(active)}
              x2={x(active)}
              y1={M.top}
              y2={M.top + plotH}
              stroke="var(--viz-text-2)"
              strokeWidth="1"
            />
          )}

          {SERIES.map((s) =>
            segments(s.key).map((d, k) => (
              <path
                key={`${s.key}-${k}`}
                d={d}
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )),
          )}
          {SERIES.map((s) =>
            data.map((t, i) =>
              t[s.key] == null ? null : (
                <circle
                  key={`${s.key}-${t.semester}`}
                  cx={x(i)}
                  cy={y(t[s.key]!)}
                  r={active === i ? 5.5 : 4}
                  fill={s.color}
                  stroke="var(--viz-surface)"
                  strokeWidth="2"
                  className="transition-[r] duration-150"
                />
              ),
            ),
          )}

          {/* çizgi sonu etiketleri */}
          {ends.map((e) => (
            <text
              key={e.key}
              x={x(e.i) + 10}
              y={e.ly}
              dy="0.32em"
              fontSize="12"
              fill="var(--viz-text)"
              fontWeight={e.key === 'cumulativeGpa' ? 700 : 500}
            >
              {tr(e.name)} {formatGpa(e.value)}
            </text>
          ))}

          {/* imleç için geniş hedef */}
          <rect
            x={M.left}
            y={M.top}
            width={plotW}
            height={plotH}
            fill="transparent"
            onPointerMove={onPointerMove}
            onPointerLeave={() => setActive(null)}
          />
        </svg>

        {activeTerm && (
          <div
            role="status"
            className="pointer-events-none absolute top-1 z-10 w-32 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg motion-safe:animate-pop dark:border-slate-700 dark:bg-slate-900/95"
            style={{ left: tooltipLeft }}
          >
            <div className="mb-1 font-semibold">{tr('{n}. Dönem', { n: activeTerm.semester })}</div>
            {SERIES.map((s) => (
              <div key={s.key} className="flex items-center gap-1.5">
                <svg width="12" height="6" aria-hidden="true">
                  <line x1="1" y1="3" x2="11" y2="3" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
                </svg>
                <strong className="tabular-nums">{formatGpa(activeTerm[s.key])}</strong>
                <span className="muted">{tr(s.name)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <details className="mt-3 text-sm">
        <summary className="btn-link w-fit cursor-pointer">{tr('Tablo olarak göster')}</summary>
        <table className="mt-2 w-full max-w-md">
          <thead>
            <tr className="muted border-b border-slate-200 text-left text-xs uppercase dark:border-slate-700">
              <th className="py-1.5 pr-4">{tr('Dönem')}</th>
              <th className="py-1.5 text-right">{tr('DNO')}</th>
              <th className="py-1.5 text-right">{tr('GNO')}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((t) => (
              <tr key={t.semester} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                <td className="py-1.5 pr-4">{tr('{n}. Dönem', { n: t.semester })}</td>
                <td className="py-1.5 text-right tabular-nums">{formatGpa(t.termGpa)}</td>
                <td className="py-1.5 text-right font-semibold tabular-nums">{formatGpa(t.cumulativeGpa)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
