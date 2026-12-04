import { formatGpa, graduationProgress, type GpaSummary } from '../types';

interface Props {
  summary: GpaSummary | null;
  /** "Alıyorum" durumundaki derslerin AKTS toplamı. */
  inProgressEcts: number;
}

/** Üstteki büyük GNO kartı: GNO, ortalamaya giren AKTS ve mezuniyete kalan AKTS ilerleme çubuğu. */
export function GpaHero({ summary, inProgressEcts }: Props) {
  const completed = summary?.completedEcts ?? 0;
  const required = summary?.requiredEcts ?? 240;
  const progress = graduationProgress(completed, inProgressEcts, required);

  return (
    <section
      aria-label="Genel durum"
      className="grid overflow-hidden rounded-3xl shadow-lg shadow-fuchsia-900/10 motion-safe:animate-fade-up md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] dark:shadow-black/30"
    >
      <div className="relative bg-linear-to-br from-rose-500 via-fuchsia-600 to-indigo-600 p-6 text-white sm:p-7">
        <div aria-hidden="true" className="absolute -top-10 -right-10 size-40 rounded-full bg-white/10 blur-2xl" />
        <div className="text-sm font-medium text-white/80">Genel not ortalaması</div>
        <div className="mt-1 text-6xl font-black tracking-tight tabular-nums sm:text-7xl" data-testid="gno">
          {formatGpa(summary?.cumulativeGpa)}
        </div>
        <div className="mt-2 text-sm text-white/80">
          <span className="font-semibold text-white">{summary?.countedEcts ?? 0} AKTS</span> ortalamaya giriyor
        </div>
      </div>

      <div className="flex flex-col justify-center gap-4 border border-t-0 border-slate-200/80 bg-white p-6 sm:p-7 md:border-t md:border-l-0 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-3 gap-3 text-center sm:text-left">
          <Stat label="Tamamlanan" value={completed} tone="text-emerald-600 dark:text-emerald-400" />
          <Stat label="Alınıyor" value={inProgressEcts} tone="text-sky-600 dark:text-sky-400" />
          <Stat label="Kalan" value={progress.remainingEcts} tone="text-rose-600 dark:text-rose-400" />
        </div>
        <div>
          <div className="mb-1.5 flex justify-between text-sm">
            <span className="font-medium">Mezuniyete ilerleme</span>
            <span className="muted tabular-nums">
              {completed} / {required} AKTS
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Mezuniyete ilerleme"
            aria-valuemin={0}
            aria-valuemax={required}
            aria-valuenow={Math.min(completed, required)}
            aria-valuetext={`${completed} / ${required} AKTS, ${progress.remainingEcts} AKTS kaldı`}
            className="flex h-3.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          >
            <div
              className="h-full bg-linear-to-r from-emerald-400 to-emerald-500 transition-[width] duration-700 ease-out"
              style={{ width: `${progress.completedPercent}%` }}
            />
            <div
              className="h-full bg-sky-400/70 bg-[repeating-linear-gradient(45deg,transparent_0_6px,rgb(255_255_255/0.35)_6px_12px)] transition-[width] duration-700 ease-out"
              style={{ width: `${progress.inProgressPercent}%` }}
            />
          </div>
          <p className="muted mt-2 text-sm">
            {progress.remainingEcts === 0
              ? '🎉 Mezuniyet için gereken AKTS tamam.'
              : `Mezuniyete ${progress.remainingEcts} AKTS kaldı (%${Math.round(progress.completedPercent)} tamam).`}
          </p>
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div>
      <div className={`text-2xl font-bold tabular-nums sm:text-3xl ${tone}`}>{value}</div>
      <div className="muted text-xs font-medium tracking-wide uppercase">{label} AKTS</div>
    </div>
  );
}
