import { useId, useState } from 'react';
import { COMPONENT_TYPES, groupScore, type ComponentType, type GradeComponent, type GroupRule } from '../gradeCalc';
import { getLang, t, tn } from '../i18n';
import { percentSuffix } from '../percentSuffix';
import { confirmDialog } from './ConfirmDialog';
import { formatScore, NumberField } from './NumberField';

type SetPart = (patch: Partial<GradeComponent>) => void;

const MIN_COUNT = 2;
const MAX_COUNT = 20;
const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** Birden fazla olabilen türlerin sorusu; diğer türlerde (vize, final, katılım) sorulmaz. */
function question(type: ComponentType): string | null {
  switch (type) {
    case 'QUIZ':
      return t('Birden fazla quiz var mı?');
    case 'HOMEWORK':
      return t('Birden fazla ödev var mı?');
    case 'LAB':
      return t('Birden fazla lab var mı?');
    case 'PROJECT':
      return t('Birden fazla proje var mı?');
    case 'OTHER':
      return t('Birden fazla not var mı?');
    default:
      return null;
  }
}

/** "%10’u" / "10%" */
const percentText = (n: number) => (getLang() === 'tr' ? `%${formatScore(n)}${percentSuffix(n)}` : `${formatScore(n)}%`);

/** Kuralın izin verdiği en büyük N: en az bir not her zaman sayılır. */
const maxN = (rule: GroupRule, count: number) => Math.max(1, rule === 'dropLowest' ? count - 1 : count);

/** Küçük sayı seçimi; eski kayıttaki aralık dışı değer de listede kalır. */
function NumberSelect({ label, value, options, onChange }: { label: string; value: number | null; options: number[]; onChange: (n: number) => void }) {
  const all = value == null || options.includes(value) ? options : [...options, value].sort((a, b) => a - b);
  return (
    <select className="w-auto" aria-label={label} value={value ?? ''} onChange={(e) => onChange(Number(e.target.value))}>
      {value == null && (
        <option value="" disabled>
          {t('Seç')}
        </option>
      )}
      {all.map((n) => (
        <option key={n} value={n}>
          {n}
        </option>
      ))}
    </select>
  );
}

function CountField({ value, onChange }: { value: number | null; onChange: (count: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm font-semibold">
      {t('Kaç tane?')}
      <NumberSelect label={t('Kaç tane?')} value={value} options={range(MIN_COUNT, MAX_COUNT)} onChange={onChange} />
    </label>
  );
}

/** Tek notlu bileşenin altında: "Birden fazla quiz var mı?" → Evet → "Kaç tane?" */
export function SplitQuestion({ part, set }: { part: GradeComponent; set: SetPart }) {
  const [asking, setAsking] = useState(false);
  const text = question(part.type);
  if (!text) return null;
  if (!asking) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="muted">{text}</span>
        <button type="button" className="btn" aria-label={`${text} ${t('Evet')}`} onClick={() => setAsking(true)}>
          {t('Evet')}
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Girilmiş tek not ilk kutuya taşınır */}
      <CountField value={null} onChange={(count) => set({ items: range(1, count).map((n) => (n === 1 ? part.score : null)), score: null })} />
      <button type="button" className="btn-link" onClick={() => setAsking(false)}>
        {t('Tek not gireceğim')}
      </button>
    </div>
  );
}

function Rule({ part, name, set }: { part: GradeComponent; name: string; set: SetPart }) {
  const group = useId();
  const count = part.items!.length;
  const rules: { rule: GroupRule; text: string; initial: number }[] = [
    { rule: 'all', text: 'Hepsinin ortalaması', initial: 1 },
    { rule: 'dropLowest', text: 'En düşük {n} tanesi sayılmaz', initial: 1 },
    { rule: 'bestOf', text: 'En iyi {n} tanesi sayılır', initial: Math.max(1, Math.min(4, count - 1)) },
  ];
  return (
    <div className="flex flex-col gap-2 text-sm" role="radiogroup" aria-label={t('{name} hesaplama kuralı', { name })}>
      {rules.map(({ rule, text, initial }) => {
        const n = part.rule === rule ? part.n : initial;
        return (
          <label key={rule} className="flex flex-wrap items-center gap-1.5">
            <input
              type="radio"
              name={group}
              aria-label={t(text, { n })}
              checked={part.rule === rule}
              onChange={() => set({ rule, n })}
            />
            {tn(text, {
              n: (
                <NumberSelect
                  label={rule === 'dropLowest' ? t('Sayılmayacak not sayısı') : t('Sayılacak not sayısı')}
                  value={n}
                  options={range(1, maxN(rule, count))}
                  onChange={(next) => set({ rule, n: next })}
                />
              ),
            })}
          </label>
        );
      })}
    </div>
  );
}

/** Birden çok notlu bileşen: numaralı kutular, sayma kuralı ve ortalama. */
export function GradeGroup({ part, name, set }: { part: GradeComponent; name: string; set: SetPart }) {
  const items = part.items!;
  const filled = items.filter((s) => s != null);
  // "Quiz 2" adlı bileşenin kutuları "Quiz 2 1" olmasın
  const itemName = /\d\s*$/.test(name) ? t(COMPONENT_TYPES[part.type]) : name;

  async function resize(count: number) {
    if (items.slice(count).some((s) => s != null) && !(await confirmDialog(t('Fazla kutulardaki notlar silinsin mi?'), { danger: true }))) return;
    set({
      items: range(0, count - 1).map((i) => items[i] ?? null),
      n: Math.min(part.n, maxN(part.rule, count)),
    });
  }

  async function single() {
    if (filled.length > 1 && !(await confirmDialog(t('Girdiğin notlar silinip tek nota dönülsün mü?'), { danger: true }))) return;
    set({ items: undefined, score: filled.length === 1 ? filled[0] : null });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <CountField value={items.length} onChange={(count) => void resize(count)} />
        <button type="button" className="btn-link" onClick={() => void single()}>
          {t('Tek not gireceğim')}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="group" aria-label={t('{name} notları', { name })}>
        {items.map((score, i) => (
          <label key={i} className="field min-w-0">
            <span className="truncate">{`${itemName} ${i + 1}`}</span>
            <NumberField
              label={`${itemName} ${i + 1}`}
              placeholder="—"
              className="w-full"
              value={score}
              onChange={(v) => set({ items: items.map((old, j) => (j === i ? v : old)) })}
            />
          </label>
        ))}
      </div>
      {filled.length < items.length && <p className="muted text-xs">{t('Boş kutular henüz girilmemiş sayılır.')}</p>}
      <Rule part={part} name={name} set={set} />
      {filled.length > 0 && (
        <p className="text-sm font-semibold">
          {t('{name} ortalaman: {score} (bu, notunun {percent})', {
            name,
            score: formatScore(groupScore(filled, part.rule, part.n)),
            percent: percentText(part.weight),
          })}
        </p>
      )}
    </>
  );
}
