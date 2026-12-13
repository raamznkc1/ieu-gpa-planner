import { DEFAULT_T_TABLE, LIMIT_GRADES, type GradeSetup, type GradeTable, type LetterMode } from '../gradeCalc';
import { t } from '../i18n';
import { NumberField } from './NumberField';

const MODES: [LetterMode, string][] = [
  ['fixed', 'Sabit tablo'],
  ['curve', 'Çan (bağıl)'],
  ['manual', 'Hocanın sınırları'],
];

function Limits({ table, onChange }: { table: GradeTable; onChange: (table: GradeTable) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
      {LIMIT_GRADES.map((grade) => (
        <label key={grade} className="flex flex-col items-center gap-1 text-xs font-bold">
          {grade} ≥
          <NumberField
            label={t('{grade} alt sınırı', { grade })}
            className="w-full px-1 text-center"
            value={table[grade]}
            onChange={(v) => onChange({ ...table, [grade]: v ?? 0 })}
          />
        </label>
      ))}
    </div>
  );
}

/** Ham notun harfe nasıl çevrileceği. */
export function GradeMode({
  setup,
  onChange,
  defaultTable,
  onSaveDefault,
  saved,
}: {
  setup: GradeSetup;
  onChange: (patch: Partial<GradeSetup>) => void;
  defaultTable: GradeTable;
  onSaveDefault: () => void;
  saved: boolean;
}) {
  return (
    <section className="card flex flex-col gap-3" aria-labelledby="mode-title">
      <h2 id="mode-title" className="text-lg font-bold tracking-tight">
        {t('Harfe çevirme')}
      </h2>
      <div className="flex gap-1 rounded-xl border border-slate-200 p-1 dark:border-slate-800" role="radiogroup" aria-label={t('Harfe çevirme')}>
        {MODES.map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={setup.mode === mode}
            className={`flex-1 rounded-lg px-2 py-2 text-sm font-semibold transition ${
              setup.mode === mode ? 'bg-slate-900 text-white dark:bg-orange-500 dark:text-slate-950' : 'muted'
            }`}
            onClick={() => onChange({ mode })}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {setup.mode === 'fixed' && (
        <>
          <Limits key="fixed" table={setup.table} onChange={(table) => onChange({ table })} />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-link text-sm" onClick={onSaveDefault}>
              {t('Varsayılanım olarak kaydet')}
            </button>
            <button type="button" className="btn-link text-sm" onClick={() => onChange({ table: { ...defaultTable } })}>
              {t('Varsayılana dön')}
            </button>
            {saved && (
              <span className="muted text-sm" role="status">
                {t('Kaydedildi')} ✓
              </span>
            )}
          </div>
        </>
      )}

      {setup.mode === 'manual' && (
        <>
          <p className="muted text-sm">{t('Hocanın açıkladığı ham puan alt sınırlarını gir.')}</p>
          <Limits key="manual" table={setup.manualTable} onChange={(manualTable) => onChange({ manualTable })} />
        </>
      )}

      {setup.mode === 'curve' && (
        <>
          <p className="muted text-sm">
            {t('Notun sınıfa göre değerlendirilir: T = 50 + 10 × (ham − ortalama) / sapma. Bilmiyorsan tahmin gir (ör. ortalama 55, sapma 15).')}
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="field">
              {t('Sınıf ortalaması')}
              <NumberField label={t('Sınıf ortalaması')} className="w-28" value={setup.mean} onChange={(mean) => onChange({ mean })} />
            </label>
            <label className="field">
              {t('Standart sapma')}
              <NumberField label={t('Standart sapma')} className="w-28" max={50} value={setup.sd} onChange={(sd) => onChange({ sd })} />
            </label>
            <label className="flex items-center gap-2 pb-2 text-sm font-semibold">
              <input type="checkbox" checked={setup.estimated} onChange={(e) => onChange({ estimated: e.target.checked })} />
              {t('Tahmini değerler')}
            </label>
            <button type="button" className="btn-link pb-2 text-sm" onClick={() => onChange({ mean: 55, sd: 15, estimated: true })}>
              {t('Örnek değerleri kullan')}
            </button>
          </div>
          <p className="text-sm font-semibold">{t('T-skoru alt sınırları')}</p>
          <Limits key="curve" table={setup.tTable} onChange={(tTable) => onChange({ tTable })} />
          <button type="button" className="btn-link self-start text-sm" onClick={() => onChange({ tTable: { ...DEFAULT_T_TABLE } })}>
            {t('Varsayılana dön')}
          </button>
        </>
      )}
      <p className="muted text-xs">{t('Harf aralıkları ve çan yöntemi hocaya göre değişir; kesin bilgi için ders izlencene/hocana bak.')}</p>
    </section>
  );
}
