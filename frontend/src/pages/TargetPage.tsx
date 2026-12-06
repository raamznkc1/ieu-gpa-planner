import { useId, useState } from 'react';
import { PageHeader } from '../components/AppShell';
import { RouteLink } from '../components/RouteLink';
import { usePlanData } from '../planData';
import { graduationRequirement, parseTarget, termRequirement, type Requirement } from '../target';
import { formatGpa, type Plan } from '../types';

const STORAGE_KEY = 'ieu-gpa-target';

const PRESETS: { value: number; label: string }[] = [
  { value: 2, label: 'Mezuniyet sınırı' },
  { value: 3, label: 'Onur' },
  { value: 3.5, label: 'Yüksek onur' },
];

/** Kayıtlı hedef; yoksa şu anki GNO'nun üstündeki ilk yarım puan (en fazla 4). */
function initialTarget(current: number | null | undefined): string {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && parseTarget(saved) != null) return saved;
  const next = current == null ? 3 : Math.min(4, Math.floor(current * 2) / 2 + 0.5);
  return formatGpa(next);
}

function ResultCard({ title, requirement, scope }: { title: string; requirement: Requirement; scope: string }) {
  const tone =
    requirement.kind === 'unreachable'
      ? 'border-red-200 dark:border-red-900/60'
      : requirement.kind === 'secured'
        ? 'border-emerald-200 dark:border-emerald-900/60'
        : 'border-slate-200/80 dark:border-slate-800';
  return (
    <section className={`card flex flex-col gap-2 ${tone}`} aria-label={title}>
      <h2 className="muted text-sm font-medium">
        {title} · {requirement.ects} AKTS
      </h2>
      {requirement.kind === 'needed' && (
        <>
          <p className="flex items-baseline gap-2">
            <span className="text-4xl font-extrabold tracking-tight tabular-nums">{formatGpa(requirement.average)}</span>
            <span className="rounded-full bg-orange-50 px-2 py-0.5 text-sm font-semibold text-orange-800 dark:bg-orange-500/15 dark:text-orange-300">
              ≈ {requirement.letter}
            </span>
          </p>
          <p className="muted text-sm">
            {scope} ortalaması en az <strong className="text-slate-900 dark:text-white">{formatGpa(requirement.average)}</strong>{' '}
            olmalı; yani derslerin ortalama <strong className="text-slate-900 dark:text-white">{requirement.letter}</strong>{' '}
            ya da üstü.
          </p>
        </>
      )}
      {requirement.kind === 'secured' && (
        <>
          <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
            <span aria-hidden="true">✓ </span>Hedef güvende
          </p>
          <p className="muted text-sm">Hangi notu alırsan al GNO'n hedefin altına düşmez.</p>
        </>
      )}
      {requirement.kind === 'unreachable' && (
        <>
          <p className="text-2xl font-extrabold text-red-700 dark:text-red-400">
            <span aria-hidden="true">✕ </span>Yetmiyor
          </p>
          <p className="muted text-sm">
            Hepsinden AA alsan bile GNO en fazla{' '}
            <strong className="text-slate-900 dark:text-white">{formatGpa(requirement.best)}</strong> olur.
          </p>
        </>
      )}
    </section>
  );
}

/** Hedef GNO: hedefe ulaşmak için bu dönem ve mezuniyete kadar gereken ortalama. */
export function TargetPage({ plan }: { plan: Plan }) {
  const { summary } = usePlanData();
  const inputId = useId();
  // Kullanıcı yazana kadar varsayılan, GNO yüklendikçe yeniden hesaplanır
  const [typed, setText] = useState<string | null>(null);
  const text = typed ?? initialTarget(summary?.cumulativeGpa);
  const target = parseTarget(text);

  function change(next: string) {
    setText(next);
    if (parseTarget(next) != null) localStorage.setItem(STORAGE_KEY, next);
  }

  const term = target == null ? null : termRequirement(plan, target);
  const graduation = target == null ? null : graduationRequirement(plan, summary, target);

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <PageHeader
        title="Hedef GNO"
        subtitle="Ulaşmak istediğin GNO'yu yaz; bu dönem ve mezuniyete kadar hangi ortalamayı tutturman gerektiğini gör."
      />
      <section className="card flex flex-col gap-4" aria-label="Hedef">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor={inputId} className="text-sm font-semibold">
              Hedef GNO
            </label>
            <input
              id={inputId}
              inputMode="decimal"
              className="w-32 text-2xl font-bold tabular-nums"
              value={text}
              onChange={(e) => change(e.target.value)}
              aria-invalid={target == null}
              aria-describedby={`${inputId}-hint`}
            />
          </div>
          <p className="muted pb-2 text-sm">
            Şu anki GNO:{' '}
            <strong className="text-slate-900 tabular-nums dark:text-white">{formatGpa(summary?.cumulativeGpa)}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Hazır hedefler">
          {PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              className="btn rounded-full px-3.5 py-1.5 text-sm"
              aria-pressed={target === p.value}
              onClick={() => change(formatGpa(p.value))}
            >
              {p.label} · {formatGpa(p.value)}
            </button>
          ))}
        </div>
        <p id={`${inputId}-hint`} className={target == null ? 'error' : 'muted text-xs'}>
          {target == null
            ? '0 ile 4 arasında bir sayı yaz (ör. 3,25).'
            : 'Hesap yaklaşıktır: tekrar alınan derslerde yeni not eskisinin yerine geçer, S/W gibi notlar ortalamaya girmez.'}
        </p>
      </section>

      {target != null && (
        <div className="grid gap-4 sm:grid-cols-2">
          {term ? (
            <ResultCard title="Bu dönem" requirement={term} scope="Bu dönem aldığın derslerin" />
          ) : (
            <section className="card muted text-sm" aria-label="Bu dönem">
              Bu dönem "Alıyorum" olarak işaretlenmiş ders yok.{' '}
              <RouteLink route="semesters" className="btn-link">
                Dönemlerim'den seç →
              </RouteLink>
            </section>
          )}
          {graduation ? (
            <ResultCard title="Mezuniyete kadar" requirement={graduation} scope="Kalan bütün derslerin" />
          ) : (
            <section className="card muted text-sm" aria-label="Mezuniyete kadar">
              Mezuniyet için gereken AKTS tamam 🎓
            </section>
          )}
        </div>
      )}
    </div>
  );
}
