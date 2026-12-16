import {
  component,
  COMPONENT_TYPES,
  TEMPLATES,
  totalWeight,
  type ComponentType,
  type GradeComponent,
  type GradeSetup,
  type GroupRule,
  type Rounding,
} from '../gradeCalc';
import { t } from '../i18n';
import { syllabusComponents, type SyllabusParts } from '../syllabus';
import { formatScore, NumberField } from './NumberField';
import { confirmDialog } from './ConfirmDialog';

type Change = (patch: Partial<GradeSetup>) => void;

function Part({ part, onChange, onRemove }: { part: GradeComponent; onChange: (next: GradeComponent) => void; onRemove: () => void }) {
  const set = (patch: Partial<GradeComponent>) => onChange({ ...part, ...patch });
  const name = part.name || t(COMPONENT_TYPES[part.type]);
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800" aria-label={name}>
      <div className="flex flex-wrap items-center gap-2">
        <select className="w-auto" aria-label={t('Tür')} value={part.type} onChange={(e) => set({ type: e.target.value as ComponentType })}>
          {Object.entries(COMPONENT_TYPES).map(([type, label]) => (
            <option key={type} value={type}>
              {t(label)}
            </option>
          ))}
        </select>
        <input className="min-w-24 flex-1" aria-label={t('Ad')} maxLength={40} value={part.name} onChange={(e) => set({ name: e.target.value })} />
        <button type="button" className="btn-danger px-2.5" aria-label={t('{name} bileşenini sil', { name })} onClick={onRemove}>
          ×
        </button>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="field">
          {t('Ağırlık %')}
          <NumberField label={t('{name} ağırlığı', { name })} value={part.weight || null} onChange={(v) => set({ weight: v ?? 0 })} />
        </label>
        {!part.items && (
          <label className="field">
            {t('Not')}
            <NumberField label={t('{name} notu', { name })} placeholder="—" value={part.score} onChange={(score) => set({ score })} />
          </label>
        )}
        {part.type !== 'FINAL' && !part.items && (
          <button type="button" className="btn-link pb-2 text-sm" onClick={() => set({ items: [part.score, null], score: null })}>
            {t('Alt notlara böl')}
          </button>
        )}
      </div>
      {part.items && (
        <>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('{name} alt notları', { name })}>
            {part.items.map((score, i) => (
              <NumberField
                key={`${part.items!.length}-${i}`}
                label={t('{name} {n}. alt not', { name, n: i + 1 })}
                placeholder="—"
                className="w-16"
                value={score}
                onChange={(v) => set({ items: part.items!.map((old, j) => (j === i ? v : old)) })}
              />
            ))}
            <button type="button" className="btn px-3 py-1.5 text-sm" aria-label={t('Alt not ekle')} onClick={() => set({ items: [...part.items!, null] })}>
              +
            </button>
            <button
              type="button"
              className="btn px-3 py-1.5 text-sm"
              aria-label={t('Son alt notu sil')}
              onClick={() => set(part.items!.length > 1 ? { items: part.items!.slice(0, -1) } : { items: undefined })}
            >
              −
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select className="w-auto max-w-full" aria-label={t('Grup kuralı')} value={part.rule} onChange={(e) => set({ rule: e.target.value as GroupRule })}>
              <option value="all">{t('Hepsinin ortalaması')}</option>
              <option value="dropLowest">{t('En düşük N tanesi silinir')}</option>
              <option value="bestOf">{t('En iyi N tanesi sayılır')}</option>
            </select>
            {part.rule !== 'all' && (
              <label className="flex items-center gap-1.5 text-sm font-semibold">
                N
                <NumberField label="N" className="w-16" max={50} value={part.n} onChange={(v) => set({ n: Math.round(v ?? 1) })} />
              </label>
            )}
          </div>
        </>
      )}
    </li>
  );
}

/** Dersin bileşenleri: şablonlar, liste, ağırlık uyarısı ve yuvarlama. */
export function GradeParts({
  setup,
  onChange,
  syllabus = null,
  suggested = false,
}: {
  setup: GradeSetup;
  onChange: Change;
  /** Dersin syllabus'taki yüzdeleri; varsa "Syllabus'tan yükle" düğmesi çıkar. */
  syllabus?: SyllabusParts | null;
  /** Gösterilen bileşenler henüz kaydedilmemiş syllabus önerisidir. */
  suggested?: boolean;
}) {
  const { components } = setup;
  const total = Math.round(totalWeight(components) * 100) / 100;

  async function replaceComponents(next: () => GradeComponent[]) {
    const filled = components.some((c) => c.score != null || c.items?.some((s) => s != null));
    if (filled && !(await confirmDialog(t('Girdiğin notlar silinip şablon uygulansın mı?'), { danger: true }))) return;
    onChange({ components: next() });
  }

  const applyTemplate = (parts: (typeof TEMPLATES)[number]['parts']) =>
    replaceComponents(() => parts.map(([type, name, weight]) => component(type, t(name), weight)));

  function add() {
    const count = components.filter((c) => c.type === 'QUIZ').length;
    onChange({ components: [...components, component('QUIZ', count ? `Quiz ${count + 1}` : 'Quiz', 10)] });
  }

  return (
    <section className="card flex flex-col gap-3" aria-labelledby="parts-title">
      <h2 id="parts-title" className="text-lg font-bold tracking-tight">
        {t('Bileşenler')}
      </h2>
      {suggested && (
        <p className="muted text-sm">
          {t('Bileşenler dersin syllabus’undan geldi; hocan farklı uyguluyorsa değiştirebilirsin.')}
        </p>
      )}
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('Hazır şablonlar')}>
        {syllabus && (
          <button type="button" className="btn-primary rounded-full px-3.5 py-1.5 text-sm" onClick={() => void replaceComponents(() => syllabusComponents(syllabus))}>
            {t('Syllabus’tan yükle')}
          </button>
        )}
        {TEMPLATES.map((template) => (
          <button key={template.label} type="button" className="btn rounded-full px-3.5 py-1.5 text-sm" onClick={() => void applyTemplate(template.parts)}>
            {t(template.label)}
          </button>
        ))}
      </div>
      <ul className="flex flex-col gap-2">
        {components.map((part) => (
          <Part
            key={part.id}
            part={part}
            onChange={(next) => onChange({ components: components.map((c) => (c.id === part.id ? next : c)) })}
            onRemove={() => onChange({ components: components.filter((c) => c.id !== part.id) })}
          />
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn" onClick={add}>
          {t('Bileşen ekle')}
        </button>
        <label className="flex items-center gap-2 text-sm font-semibold">
          {t('Yuvarlama')}
          <select className="w-auto" value={setup.rounding} onChange={(e) => onChange({ rounding: e.target.value as Rounding })}>
            <option value="none">{t('Yok')}</option>
            <option value="nearest">{t('En yakın tam sayı')}</option>
            <option value="up">{t('Yukarı')}</option>
          </select>
        </label>
      </div>
      {components.length > 0 && total !== 100 && (
        <p className="warn" role="alert">
          {t('Ağırlıkların toplamı %{n}; %100 olmalı.', { n: formatScore(total) })}
        </p>
      )}
    </section>
  );
}
