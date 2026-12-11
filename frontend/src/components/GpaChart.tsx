import { formatDecimal, t as tr } from '../i18n';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { formatGpa, type SemesterGpa } from '../types';

export type SeriesKey = 'cumulativeGpa' | 'termGpa';

interface Props {
  terms: SemesterGpa[];
  /** Gösterilecek seriler (varsayılan ikisi). Tek seride lejant yoktur; başlık seriyi söyler. */
  series?: SeriesKey[];
  /** İpucunda dönem numarasının yanına yazılacak takvim etiketi (ör. "2025-26 Bahar"). */
  termLabel?: (semester: number) => string | null;
  /** Bu dönemden başlayan GNO noktaları gerçek değil hedefe giden tahmindir: kesikli çizgi (yalnızca GNO serisi). */
  futureFrom?: number;
  /** Yatay hedef çizgisi. */
  target?: number;
  /** "Tablo olarak göster" bölümü (varsayılan açık). */
  table?: boolean;
}

/** GNO düz çizgi ve altı dolgulu; DNO kesikli çizgi (renk körlüğünde ve baskıda da ayrılsın). */
const ALL_SERIES: { key: SeriesKey; name: string; color: string; dash?: string }[] = [
  { key: 'cumulativeGpa', name: 'GNO', color: 'var(--series-gno)' },
  { key: 'termGpa', name: 'DNO', color: 'var(--series-dno)', dash: '6 5' },
];

const HEIGHT = 240;
const M = { top: 14, right: 78, bottom: 30, left: 34 };
const TOOLTIP_W = 184;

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
export function GpaChart({ terms, series: shown = ['cumulativeGpa', 'termGpa'], termLabel, futureFrom, target, table = true }: Props) {
  const data = chartTerms(terms);
  const SERIES = ALL_SERIES.filter((s) => shown.includes(s.key));
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  const gradient = useId();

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
  const ticks = yDomain([
    ...SERIES.flatMap((s) => data.flatMap((t) => (t[s.key] == null ? [] : [t[s.key]!]))),
    ...(target != null ? [target] : []),
  ]);
  const isFuture = (i: number) => futureFrom != null && data[i].semester >= futureFrom;
  const y = (v: number) => M.top + plotH - ((v - ticks[0]) / (4 - ticks[0])) * plotH;

  /** Ardışık notlu noktaları ayrı çizgi parçalarına böler (notsuz dönemde çizgi kesilir). */
  function segments(key: SeriesKey, part: 'all' | 'past' | 'future' = 'all'): { d: string; area: string }[] {
    const out: { d: string; area: string }[] = [];
    let current: [number, number][] = [];
    const flush = () => {
      if (!current.length) return;
      const d = current.map(([px, py], k) => `${k ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
      const bottom = (M.top + plotH).toFixed(1);
      out.push({ d, area: `${d} L${current.at(-1)![0].toFixed(1)},${bottom} L${current[0][0].toFixed(1)},${bottom} Z` });
      current = [];
    };
    data.forEach((t, i) => {
      const v = t[key];
      // Kesikli parça son gerçek noktadan başlar, çizgi kopmasın
      const inPart =
        part === 'all' ||
        (part === 'past' ? !isFuture(i) : isFuture(i) || (i + 1 < data.length && isFuture(i + 1)));
      if (v == null || !inPart) flush();
      else current.push([x(i), y(v)]);
    });
    flush();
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
  // Sığıyorsa x ekseninde "3. dönem", dar ekranda yalnızca "3."
  const wideLabels = data.length < 2 || plotW / (data.length - 1) >= 76;
  // İpucu noktanın yanında durur, üstünü örtmez: sol yarıda sağa, sağ yarıda sola
  const tooltipLeft =
    active == null
      ? 0
      : Math.max(
          0,
          Math.min(width - TOOLTIP_W, x(active) < width / 2 ? x(active) + 14 : x(active) - 14 - TOOLTIP_W),
        );

  return (
    <div className="viz-root">
      <div
        className={`mb-2 flex-wrap items-center gap-x-4 gap-y-1 text-sm ${SERIES.length > 1 ? 'flex' : 'hidden'}`}
        aria-hidden="true"
      >
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <svg width="22" height="10">
              <line x1="2" y1="5" x2="20" y2="5" stroke={s.color} strokeWidth="2" strokeLinecap="round" strokeDasharray={s.dash ? '4 3' : undefined} />
              <circle cx="11" cy="5" r="3.5" fill={s.color} />
            </svg>
            <span className="text-slate-700 dark:text-slate-300">
              {tr(s.name)}{' '}
              <span className="muted">· {s.key === 'termGpa' ? tr('dönem ortalaması') : tr('o döneme kadarki genel')}</span>
            </span>
          </span>
        ))}
      </div>

      {futureFrom != null && (
        <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-hidden="true">
          <span className="inline-flex items-center gap-1.5">
            <svg width="22" height="10"><line x1="2" y1="5" x2="20" y2="5" stroke="var(--series-gno)" strokeWidth="2.5" strokeLinecap="round" /></svg>
            {tr('Gerçek GNO')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width="22" height="10"><line x1="2" y1="5" x2="20" y2="5" stroke="var(--series-gno)" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 3" /></svg>
            {tr('Hedefe giden GNO')}
          </span>
          {target != null && (
            <span className="inline-flex items-center gap-1.5">
              <svg width="22" height="10"><line x1="2" y1="5" x2="20" y2="5" stroke="var(--series-dno)" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 4" /></svg>
              {tr('Hedef')}
            </span>
          )}
        </div>
      )}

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
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--series-gno)', stopOpacity: 'var(--series-gno-area)' }} />
              <stop offset="1" style={{ stopColor: 'var(--series-gno)', stopOpacity: 0 }} />
            </linearGradient>
          </defs>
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
              {wideLabels ? tr('{n}. dönem', { n: t.semester }) : `${t.semester}.`}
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
              strokeDasharray="4 4"
            />
          )}

          {/* GNO çizgisinin altı hafif turuncu */}
          {shown.includes('cumulativeGpa') &&
            segments('cumulativeGpa', 'past').map((seg, k) => (
              <path key={`area-${k}`} d={seg.area} fill={`url(#${gradient})`} data-testid="gno-area" />
            ))}

          {/* hedef çizgisi */}
          {target != null && (
            <g data-testid="target-line">
              <line x1={M.left} x2={width - M.right} y1={y(target)} y2={y(target)} stroke="var(--series-dno)" strokeWidth="1.5" strokeDasharray="2 4" strokeLinecap="round" />
              <text x={M.left + 4} y={y(target) - 5} fontSize="11" fontWeight={600} fill="var(--viz-text)">
                {tr('Hedef')} {formatGpa(target)}
              </text>
            </g>
          )}

          {SERIES.flatMap((s) =>
            (futureFrom != null && s.key === 'cumulativeGpa'
              ? [...segments(s.key, 'past').map((seg) => ({ seg, dash: s.dash })), ...segments(s.key, 'future').map((seg) => ({ seg, dash: '6 5' }))]
              : segments(s.key).map((seg) => ({ seg, dash: s.dash }))
            ).map(({ seg, dash }, k) => (
              <path
                key={`${s.key}-${k}`}
                d={seg.d}
                fill="none"
                stroke={s.color}
                strokeDasharray={dash}
                strokeWidth={dash ? 2 : 2.5}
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
                  fill={futureFrom != null && s.key === 'cumulativeGpa' && isFuture(i) ? 'var(--viz-surface)' : s.color}
                  stroke={futureFrom != null && s.key === 'cumulativeGpa' && isFuture(i) ? s.color : 'var(--viz-surface)'}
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
            className="pointer-events-none absolute top-1 z-10 rounded-xl bg-slate-900 px-3 py-2 text-xs text-white shadow-lg ring-1 ring-white/10 motion-safe:animate-pop dark:bg-slate-800"
            style={{ left: tooltipLeft, width: TOOLTIP_W }}
          >
            <div className="font-semibold">
              {tr('{n}. dönem', { n: activeTerm.semester })}
              {termLabel?.(activeTerm.semester) && (
                <span className="font-normal text-slate-300"> · {termLabel(activeTerm.semester)}</span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3">
              {SERIES.map((s) => (
                <span key={s.key} className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: s.color }} />
                  <span className="text-slate-300">{tr(s.name)}</span>
                  <strong className="tabular-nums">{formatGpa(activeTerm[s.key])}</strong>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {table && (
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
      )}
    </div>
  );
}
