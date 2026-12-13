import { useState } from 'react';
import {
  isEmpty,
  LIMIT_GRADES,
  letterFor,
  rawScore,
  requirements,
  tScore,
  type CalcGrade,
  type GradeComponent,
  type GradeSetup,
  type Requirement,
} from '../gradeCalc';
import { t } from '../i18n';
import { navigate } from '../routes';
import { setPendingSimulation } from '../suggestions';
import { savePick } from '../termPicks';
import { gradeTone, type PlanCourse } from '../types';
import { formatScore, NumberField } from './NumberField';
import { TONE_CLASSES } from './tones';

function GradeBadge({ grade }: { grade: CalcGrade }) {
  return <span className={`inline-block w-10 shrink-0 rounded-lg border py-0.5 text-center text-sm font-bold ${TONE_CLASSES[gradeTone(grade)]}`}>{grade}</span>;
}

/** "BB için finalden en az 72" */
function sentence(grade: string, requirement: Requirement, targets: GradeComponent[]): string {
  if (requirement.kind === 'guaranteed') return t('{grade}: Garanti', { grade });
  if (requirement.kind === 'unreachable') return t('{grade}: Ulaşılamaz', { grade });
  const n = requirement.score;
  if (targets.length > 1) return t('{grade} için boş notların her birinden en az {n}', { grade, n });
  if (targets[0].type === 'FINAL') return t('{grade} için finalden en az {n}', { grade, n });
  return t('{grade} için {name} notun en az {n}', { grade, name: targets[0].name, n });
}

/** Gereken puanlar (boş not varsa) ya da sonuç, "ya şöyle olursa" kaydırıcısı ve harfi derse uygulama. */
export function GradeResults({ setup, course }: { setup: GradeSetup; course: PlanCourse }) {
  const [target, setTarget] = useState('all');
  const [assumed, setAssumed] = useState(60);
  const [slider, setSlider] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const empty = setup.components.filter(isEmpty);
  const chosen = empty.find((c) => c.id === target);
  const unknown = { target: chosen ? chosen.id : 'all', assumed };
  const targets = chosen ? [chosen] : empty;
  const curveMissing = setup.mode === 'curve' && tScore(0, setup.mean, setup.sd) == null;
  if (setup.components.length === 0) return null;

  // Kaydırıcı: boş not varsa onları, yoksa finali "ya şöyle olsaydı" diye değiştirir
  const final = setup.components.find((c) => c.type === 'FINAL' && !c.items);
  const slid = targets.length ? targets : final ? [final] : [];
  const sliderValue = slider ?? (targets.length ? 60 : (final?.score ?? 60));
  // Final girilmişse ve kaydırıldıysa notu yok sayılıp kaydırıcının puanı kullanılır
  const rescored = !targets.length && final && slider != null;
  const raw = rescored
    ? rawScore({ ...setup, components: setup.components.map((c) => (c.id === final.id ? { ...c, score: null } : c)) }, slider)
    : rawScore(setup, targets.length ? sliderValue : 0, unknown);
  const letter = letterFor(setup, raw);
  const tValue = setup.mode === 'curve' ? tScore(raw, setup.mean, setup.sd) : null;
  const required = targets.length ? requirements(setup, unknown) : null;
  const tText = tValue != null && <span className="muted">· T = {formatScore(tValue)}</span>;
  const summary = t('Ham not {raw} → {grade}', { raw: formatScore(raw), grade: letter ?? '?' });
  const sliderName = slid.length === 1 ? slid[0].name : t('Boş notlar');

  return (
    <section className="card flex flex-col gap-3" aria-labelledby="result-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="result-title" className="text-lg font-bold tracking-tight">
          {targets.length ? t('Kaç almalısın?') : t('Sonuç')}
        </h2>
        {setup.mode === 'curve' && setup.estimated && (
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE_CLASSES.yellow}`}>{t('tahmini')}</span>
        )}
      </div>

      {curveMissing && <p className="warn">{t('Çan için sınıf ortalamasını ve standart sapmayı gir.')}</p>}

      {empty.length > 1 && (
        <div className="flex flex-wrap items-end gap-3">
          <label className="field min-w-48 flex-1">
            {t('Neyi hesaplayayım?')}
            <select value={chosen ? chosen.id : 'all'} onChange={(e) => setTarget(e.target.value)}>
              <option value="all">{t('Bütün boş notlar (aynı puan)')}</option>
              {empty.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {chosen && (
            <label className="field">
              {t('Diğer boşlar için varsayım')}
              <NumberField label={t('Diğer boşlar için varsayım')} value={assumed} onChange={(v) => setAssumed(v ?? 0)} />
            </label>
          )}
        </div>
      )}

      {required && (
        <ul className="flex flex-col gap-1.5" aria-label={t('Gereken puanlar')}>
          {LIMIT_GRADES.map((grade) => (
            <li key={grade} className={`flex items-center gap-3 text-sm ${required[grade].kind === 'unreachable' ? 'muted' : ''}`}>
              <GradeBadge grade={grade} />
              <span>{sentence(grade, required[grade], targets)}</span>
            </li>
          ))}
        </ul>
      )}

      {!targets.length && !curveMissing && (
        <p className="flex flex-wrap items-baseline gap-2 text-2xl font-extrabold tracking-tight tabular-nums">
          {summary} <span className="text-sm font-medium">{tText}</span>
        </p>
      )}

      {slid.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t('Ya şöyle olursa: {name} {n}', { name: sliderName, n: sliderValue })}
            <input type="range" min={0} max={100} step={1} className="accent-orange-600" value={sliderValue} onChange={(e) => setSlider(Number(e.target.value))} />
          </label>
          {targets.length > 0 && (
            <p className="flex items-center gap-2 text-sm tabular-nums" role="status">
              {letter && <GradeBadge grade={letter} />}
              {summary}
              {tText}
            </p>
          )}
        </div>
      )}

      {letter && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">{t('Bu harfi derse uygula ({grade})', { grade: letter })}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn"
              onClick={() => {
                savePick(course.courseCode, letter);
                setNote(t('{code} için beklenen not {grade} olarak yazıldı', { code: course.courseCode, grade: letter }));
              }}
            >
              {t('Beklenen not yap')}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setPendingSimulation([{ courseCode: course.courseCode, ects: course.ects, grade: letter }], course.semester);
                navigate('simulation');
              }}
            >
              {t('Simülasyona gönder')}
            </button>
          </div>
          {note && (
            <p className="muted text-sm" role="status">
              {note}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
