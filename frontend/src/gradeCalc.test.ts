import { describe, expect, it } from 'vitest';
import {
  applyRounding,
  component,
  emptySetup,
  groupScore,
  letterFor,
  parseSetup,
  parseTable,
  rawScore,
  requirements,
  totalWeight,
  tScore,
  type GradeComponent,
  type GradeSetup,
} from './gradeCalc';

const midterm = (score: number | null, weight = 40): GradeComponent => ({ ...component('MIDTERM', 'Vize', weight), score });
const final = (score: number | null, weight = 60): GradeComponent => ({ ...component('FINAL', 'Final', weight), score });
const setup = (components: GradeComponent[], patch: Partial<GradeSetup> = {}): GradeSetup => ({
  ...emptySetup(),
  components,
  ...patch,
});

describe('ağırlıklar', () => {
  it('ham not ağırlıklı toplamdır', () => {
    expect(rawScore(setup([midterm(70), final(80)]), 0)).toBe(76);
    expect(totalWeight([midterm(1), final(1)])).toBe(100);
  });

  it('toplam 100 değilse eksik ağırlık puan getirmez', () => {
    expect(rawScore(setup([midterm(100, 30), final(100, 30)]), 0)).toBe(60);
  });
});

describe('grup kuralları', () => {
  const scores = [40, 90, 70, 80];

  it('hepsinin ortalaması, en düşük N silme ve en iyi N', () => {
    expect(groupScore(scores, 'all', 1)).toBe(70);
    expect(groupScore(scores, 'dropLowest', 1)).toBe(80);
    expect(groupScore(scores, 'dropLowest', 2)).toBe(85);
    expect(groupScore(scores, 'bestOf', 1)).toBe(90);
    expect(groupScore(scores, 'bestOf', 10)).toBe(70);
  });

  it('hepsi silinse bile en iyi not kalır; boş grup 0', () => {
    expect(groupScore(scores, 'dropLowest', 9)).toBe(90);
    expect(groupScore([], 'all', 1)).toBe(0);
  });

  it('gruptaki boş notlar bilinmeyen puanı alır', () => {
    const quiz = { ...component('QUIZ', 'Quiz', 100), items: [100, null, 40], rule: 'dropLowest' as const, n: 1 };
    expect(rawScore(setup([quiz]), 80)).toBe(90);
    expect(rawScore(setup([quiz]), 0)).toBe(70);
  });
});

describe('yuvarlama', () => {
  it('yok, en yakın, yukarı', () => {
    expect(applyRounding(79.4, 'none')).toBe(79.4);
    expect(applyRounding(79.5, 'nearest')).toBe(80);
    expect(applyRounding(79.1, 'up')).toBe(80);
    // kayan nokta artığı bir üst sayıya taşımaz
    expect(applyRounding(0.7 * 100, 'up')).toBe(70);
  });

  it('yuvarlama gereken puanı düşürür', () => {
    const parts = [midterm(72), final(null)];
    expect(requirements(setup(parts))!.BB).toEqual({ kind: 'atLeast', score: 86 });
    expect(requirements(setup(parts, { rounding: 'nearest' }))!.BB).toEqual({ kind: 'atLeast', score: 85 });
  });
});

describe('harf', () => {
  it('sabit tablo ve değiştirilen sınırlar', () => {
    const s = setup([]);
    expect(letterFor(s, 90)).toBe('AA');
    expect(letterFor(s, 76.4)).toBe('CB');
    expect(letterFor(s, 49.9)).toBe('FF');
    expect(letterFor({ ...s, table: { ...s.table, BB: 72 } }, 76.4)).toBe('BB');
  });

  it('çan: T = 50 + 10 × (ham − ortalama) / sapma', () => {
    expect(tScore(70, 55, 15)).toBe(60);
    const s = setup([], { mode: 'curve', mean: 55, sd: 15 });
    expect(letterFor(s, 70)).toBe('BA');
    expect(letterFor(s, 55)).toBe('CB');
    expect(letterFor(s, 20)).toBe('FF');
  });

  it('çan bilgisi eksik ya da sapma 0 ise hesaplanmaz', () => {
    expect(tScore(70, null, 15)).toBeNull();
    expect(tScore(70, 55, 0)).toBeNull();
    expect(letterFor(setup([], { mode: 'curve' }), 70)).toBeNull();
    expect(requirements(setup([final(null)], { mode: 'curve' }))).toBeNull();
  });
});

describe('gereken puan', () => {
  it('finalden en az kaç gerektiğini söyler', () => {
    const required = requirements(setup([midterm(70), final(null)]))!;
    expect(required.BB).toEqual({ kind: 'atLeast', score: 87 });
    expect(required.FD).toEqual({ kind: 'atLeast', score: 37 });
  });

  it('100 yetmiyorsa ulaşılamaz, 0 yetiyorsa garanti', () => {
    expect(requirements(setup([midterm(40), final(null)]))!.AA).toEqual({ kind: 'unreachable' });
    expect(requirements(setup([midterm(100, 60), final(null, 40)]))!.DD).toEqual({ kind: 'guaranteed' });
  });

  it('tam sınır: 100 ile ulaşılan harf ulaşılabilir', () => {
    expect(requirements(setup([midterm(75), final(null)]))!.AA).toEqual({ kind: 'atLeast', score: 100 });
  });

  it('birden çok boşta hepsi aynı puanı alır ya da biri seçilip diğerleri varsayılır', () => {
    const parts = [midterm(null), final(null)];
    expect(requirements(setup(parts))!.CC).toEqual({ kind: 'atLeast', score: 70 });
    const onlyFinal = { target: parts[1].id, assumed: 40 };
    expect(requirements(setup(parts), onlyFinal)!.CC).toEqual({ kind: 'atLeast', score: 90 });
  });

  it('çanda gereken ham puan T sınırından bulunur', () => {
    const s = setup([final(null, 100)], { mode: 'curve', mean: 60, sd: 10 });
    expect(requirements(s)!.BB).toEqual({ kind: 'atLeast', score: 65 });
  });
});

describe('saklanan veri', () => {
  it('eski "hocanın sınırları" kaydı aynı sınırlarla sabit tabloya çevrilir', () => {
    const { table } = emptySetup();
    const manualTable = { ...table, BB: 72 };
    const old = { ...emptySetup(), components: [midterm(70)], mode: 'manual', manualTable };
    const moved = parseSetup(JSON.stringify(old))!;
    expect(moved).toMatchObject({ mode: 'fixed', table: manualTable });
    expect(moved.components[0].score).toBe(70);
    expect(moved).not.toHaveProperty('manualTable');

    const curve = parseSetup(JSON.stringify({ ...old, mode: 'curve' }))!;
    expect(curve).toMatchObject({ mode: 'curve', table });
    expect(curve).not.toHaveProperty('manualTable');
  });

  it('bozuk metin yok sayılır, eksik alanlar tamamlanır', () => {
    expect(parseSetup('x')).toBeNull();
    expect(parseSetup('{}')).toBeNull();
    expect(parseSetup('{"components":[]}')!.mode).toBe('fixed');
    expect(parseTable('{"AA":90}')).toBeNull();
    expect(parseTable(JSON.stringify(emptySetup().table))!.FD).toBe(50);
  });
});
