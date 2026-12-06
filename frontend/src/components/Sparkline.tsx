import { useId } from 'react';

interface Props {
  values: number[];
  /** Çizgi rengi (CSS rengi ya da değişkeni). */
  color: string;
  /** Altını hafif dolguyla doldur. */
  area?: boolean;
  className?: string;
}

const W = 120;
const H = 36;
const PAD = 3;
const MIN_SPAN = 0.5;

/**
 * Kartlardaki küçük gidişat çizgisi. Değerler kartın metninde zaten yazdığı için yalnızca süstür (aria-hidden).
 * İkiden az değer varsa hiçbir şey çizmez.
 */
export function Sparkline({ values, color, area = false, className = '' }: Props) {
  const gradient = useId();
  if (values.length < 2) return null;
  // Ölçek en az MIN_SPAN puan: 0,05'lik bir değişim uçurum gibi görünmesin.
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = Math.max(high - low, MIN_SPAN);
  const min = (low + high) / 2 - span / 2;
  const points = values.map((v, i) => {
    const x = PAD + (i / (values.length - 1)) * (W - PAD * 2);
    const y = PAD + (1 - (v - min) / span) * (H - PAD * 2);
    return [x, y] as const;
  });
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const lastX = points.at(-1)![0];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      data-testid="sparkline"
      className={`viz-root h-9 w-full overflow-visible ${className}`}
    >
      {area && (
        <>
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" style={{ stopColor: color, stopOpacity: 0.35 }} />
              <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <path d={`${line} L${lastX.toFixed(1)} ${H} L${points[0][0].toFixed(1)} ${H} Z`} fill={`url(#${gradient})`} />
        </>
      )}
      <path
        d={line}
        fill="none"
        style={{ stroke: color }}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
