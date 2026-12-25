// Ders içi puan hesabı: bileşen ağırlıklarından ham not, ham nottan harf ve hedef harf için gereken puan.
// Saf fonksiyonlar; GNO hesabı değildir (o sunucudadır).

export const COMPONENT_TYPES = {
  MIDTERM: 'Vize',
  QUIZ: 'Quiz',
  HOMEWORK: 'Ödev',
  PROJECT: 'Proje',
  LAB: 'Lab',
  PARTICIPATION: 'Katılım',
  FINAL: 'Final',
  OTHER: 'Diğer',
} as const;
export type ComponentType = keyof typeof COMPONENT_TYPES;

/** Alt notlu grubun kuralı: hepsinin ortalaması, en düşük N silinir, en iyi N sayılır. */
export type GroupRule = 'all' | 'dropLowest' | 'bestOf';
export type Rounding = 'none' | 'nearest' | 'up';
export type LetterMode = 'fixed' | 'curve';

export interface GradeComponent {
  id: string;
  type: ComponentType;
  name: string;
  /** Ağırlık (%); grupta bütün alt notların toplam ağırlığı. */
  weight: number;
  /** Alınan not (0–100); null = henüz yok. Grupta kullanılmaz. */
  score: number | null;
  /** Varsa bileşen bir gruptur. */
  items?: (number | null)[];
  rule: GroupRule;
  n: number;
}

/** FF dışındaki harfler, yüksekten düşüğe; her birinin alt sınırı tabloda durur. */
export const LIMIT_GRADES = ['AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD'] as const;
export type LimitGrade = (typeof LIMIT_GRADES)[number];
export type CalcGrade = LimitGrade | 'FF';
export type GradeTable = Record<LimitGrade, number>;

const table = (...limits: number[]) => Object.fromEntries(LIMIT_GRADES.map((g, i) => [g, limits[i]])) as GradeTable;

export const DEFAULT_TABLE = table(90, 85, 80, 75, 70, 65, 60, 50);
/** T-skoru için alt sınırlar. */
export const DEFAULT_T_TABLE = table(65, 60, 55, 50, 45, 40, 35, 30);

export interface GradeSetup {
  components: GradeComponent[];
  rounding: Rounding;
  mode: LetterMode;
  /** Sabit tablo; hoca sınırlarını açıkladıysa kullanıcı düzenler. */
  table: GradeTable;
  /** Çan: T-skoru aralıkları. */
  tTable: GradeTable;
  mean: number | null;
  sd: number | null;
  /** Ortalama ve sapma kullanıcının tahmini mi. */
  estimated: boolean;
}

export const newId = () => Math.random().toString(36).slice(2, 9);

export function component(type: ComponentType, name: string, weight: number): GradeComponent {
  return { id: newId(), type, name, weight, score: null, rule: 'all', n: 1 };
}

export const TEMPLATES: { label: string; parts: [ComponentType, string, number][] }[] = [
  { label: 'Vize %40 + Final %60', parts: [['MIDTERM', 'Vize', 40], ['FINAL', 'Final', 60]] },
  {
    label: 'Vize %30 + Quiz %10 + Ödev %10 + Final %50',
    parts: [['MIDTERM', 'Vize', 30], ['QUIZ', 'Quiz', 10], ['HOMEWORK', 'Ödev', 10], ['FINAL', 'Final', 50]],
  },
  { label: '2 Vize + Final', parts: [['MIDTERM', 'Vize 1', 30], ['MIDTERM', 'Vize 2', 30], ['FINAL', 'Final', 40]] },
  { label: 'Boş', parts: [] },
];

export function emptySetup(defaultTable: GradeTable = DEFAULT_TABLE): GradeSetup {
  return {
    components: [],
    rounding: 'none',
    mode: 'fixed',
    table: { ...defaultTable },
    tTable: { ...DEFAULT_T_TABLE },
    mean: null,
    sd: null,
    estimated: false,
  };
}

export const totalWeight = (components: GradeComponent[]) => components.reduce((sum, c) => sum + (c.weight || 0), 0);

export const isEmpty = (c: GradeComponent) => (c.items ? c.items.some((s) => s == null) : c.score == null);

/** Grubun puanı; kural her durumda en az bir notu sayar. */
export function groupScore(scores: number[], rule: GroupRule, n: number): number {
  const sorted = [...scores].sort((a, b) => b - a);
  const count =
    rule === 'dropLowest' ? sorted.length - n : rule === 'bestOf' ? n : sorted.length;
  const kept = sorted.slice(0, Math.max(1, Math.min(sorted.length, count)));
  return kept.length ? kept.reduce((sum, s) => sum + s, 0) / kept.length : 0;
}

/** Boş notlar `fill` ile doldurulduğunda bileşenin puanı. */
function componentScore(c: GradeComponent, fill: number): number {
  if (!c.items) return c.score ?? fill;
  return groupScore(c.items.map((s) => s ?? fill), c.rule, c.n);
}

export function applyRounding(value: number, rounding: Rounding): number {
  // 79.99999999 gibi kayan nokta artıkları yuvarlamayı bozmasın
  const clean = Math.round(value * 1e6) / 1e6;
  if (rounding === 'nearest') return Math.round(clean);
  if (rounding === 'up') return Math.ceil(clean);
  return clean;
}

/**
 * Hangi boşların hesaplandığı: 'all' bütün boşlar aynı puanı alır; bir bileşen kimliği verilirse yalnızca o,
 * diğer boşlar `assumed` puanını alır.
 */
export interface Unknown {
  target: string;
  assumed: number;
}

export const ALL_UNKNOWN: Unknown = { target: 'all', assumed: 0 };

/** Bilinmeyenlere x verildiğinde (yuvarlanmış) ham not. */
export function rawScore(setup: GradeSetup, x: number, unknown: Unknown = ALL_UNKNOWN): number {
  const sum = setup.components.reduce((total, c) => {
    const fill = unknown.target === 'all' || unknown.target === c.id ? x : unknown.assumed;
    return total + (c.weight || 0) * componentScore(c, fill);
  }, 0);
  return applyRounding(sum / 100, setup.rounding);
}

export function tScore(raw: number, mean: number | null, sd: number | null): number | null {
  if (mean == null || sd == null || sd <= 0) return null;
  return 50 + (10 * (raw - mean)) / sd;
}

const limitsOf = (setup: GradeSetup) => (setup.mode === 'curve' ? setup.tTable : setup.table);

/** Ham notun karşılaştırılan değeri: çanda T-skoru, diğerlerinde kendisi. */
function compared(setup: GradeSetup, raw: number): number | null {
  return setup.mode === 'curve' ? tScore(raw, setup.mean, setup.sd) : raw;
}

const reaches = (value: number, limit: number) => value >= limit - 1e-9;

/** Harf; çan modunda ortalama ya da sapma eksikse null. */
export function letterFor(setup: GradeSetup, raw: number): CalcGrade | null {
  const value = compared(setup, raw);
  if (value == null) return null;
  const limits = limitsOf(setup);
  return LIMIT_GRADES.find((g) => reaches(value, limits[g])) ?? 'FF';
}

export type Requirement = { kind: 'guaranteed' } | { kind: 'unreachable' } | { kind: 'atLeast'; score: number };

/** Her harf için bilinmeyenlerden gereken en düşük tam puan; hesaplanamıyorsa (çan bilgisi eksik) null. */
export function requirements(setup: GradeSetup, unknown: Unknown = ALL_UNKNOWN): Record<LimitGrade, Requirement> | null {
  if (compared(setup, 0) == null) return null;
  const limits = limitsOf(setup);
  const entries = LIMIT_GRADES.map((grade): [LimitGrade, Requirement] => {
    const ok = (x: number) => reaches(compared(setup, rawScore(setup, x, unknown))!, limits[grade]);
    if (ok(0)) return [grade, { kind: 'guaranteed' }];
    if (!ok(100)) return [grade, { kind: 'unreachable' }];
    let low = 0;
    let high = 100;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (ok(mid)) high = mid;
      else low = mid;
    }
    return [grade, { kind: 'atLeast', score: high }];
  });
  return Object.fromEntries(entries) as Record<LimitGrade, Requirement>;
}

/** Eski kayıtlarda ayrı bir "Hocanın sınırları" modu ve tablosu vardı. */
type StoredSetup = Partial<Omit<GradeSetup, 'mode'>> & { mode?: LetterMode | 'manual'; manualTable?: GradeTable };

/**
 * Saklanan metni okur; bozuksa null. Eksik alanlar varsayılanla tamamlanır.
 * Eski "Hocanın sınırları" kaydı, aynı sınırlarla sabit tabloya çevrilir.
 */
export function parseSetup(text: string): GradeSetup | null {
  try {
    const raw = JSON.parse(text) as StoredSetup | null;
    if (!raw || !Array.isArray(raw.components)) return null;
    const { manualTable, mode = 'fixed', ...rest } = raw;
    const setup = { ...emptySetup(), ...rest };
    if (mode !== 'manual') return { ...setup, mode };
    return { ...setup, mode: 'fixed', table: { ...setup.table, ...manualTable } };
  } catch {
    return null;
  }
}

export function parseTable(text: string | null | undefined): GradeTable | null {
  try {
    const raw = text ? (JSON.parse(text) as GradeTable) : null;
    return raw && LIMIT_GRADES.every((g) => typeof raw[g] === 'number') ? raw : null;
  } catch {
    return null;
  }
}
