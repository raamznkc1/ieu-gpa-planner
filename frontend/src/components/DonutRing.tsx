import type { ReactNode } from 'react';

export interface RingSegment {
  /** Yüzde (0–100); toplamın 100'ü aşan kısmı çizilmez. */
  percent: number;
  /** SVG stroke sınıfı, ör. "stroke-orange-600". */
  className: string;
}

/** Bağımlılıksız halka grafik: dilimler saat 12'den başlayıp saat yönünde sıralanır, kalan kısım iz rengiyle. */
export function DonutRing({
  segments,
  label,
  children,
  size = 112,
  stroke = 12,
}: {
  segments: RingSegment[];
  /** Ekran okuyucu için grafiğin tamamını anlatan metin. */
  label: string;
  /** Ortadaki içerik. */
  children?: ReactNode;
  size?: number;
  stroke?: number;
}) {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" width={size} height={size} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-slate-200 dark:stroke-slate-700"
        />
        {segments.map((s, i) => {
          const pct = Math.max(0, Math.min(100 - offset, s.percent));
          const length = (pct / 100) * circumference;
          const dash = (
            <circle
              key={i}
              data-testid="ring-segment"
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              strokeWidth={stroke}
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-(offset / 100) * circumference}
              className={s.className}
            />
          );
          offset += pct;
          return pct > 0 ? dash : null;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}
