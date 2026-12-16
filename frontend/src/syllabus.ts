// Derslerin syllabus'taki değerlendirme yüzdeleri (scripts/fetch-syllabi.mjs üretir); yalnız not hesaplayıcı sayfasında yüklenir.
import { component, COMPONENT_TYPES, type ComponentType, type GradeComponent } from './gradeCalc';
import { t } from './i18n';

/** Bir satır: bileşen türü, sınav/ödev adedi, toplam ağırlık (%). */
export type SyllabusParts = [ComponentType, number, number][];
export type SyllabusTable = Record<string, SyllabusParts>;

let loading: Promise<SyllabusTable> | null = null;

/** Veri dosyası ilk istekte ayrı parça olarak inip bellekte kalır; inemezse boş döner (hesaplayıcı eskisi gibi çalışır). */
export function loadSyllabus(): Promise<SyllabusTable> {
  loading ??= import('./data/syllabus.json')
    .then((module) => module.default as unknown as SyllabusTable)
    .catch(() => {
      loading = null;
      return {};
    });
  return loading;
}

/** Syllabus satırlarından bileşenler; birden fazla adet olan satır alt notlu grup olur (ağırlık grubun toplamıdır). */
export function syllabusComponents(parts: SyllabusParts): GradeComponent[] {
  return parts.map(([type, count, weight]) => {
    const part = component(type, t(COMPONENT_TYPES[type]), weight);
    return count > 1 && type !== 'FINAL' ? { ...part, items: Array<number | null>(count).fill(null) } : part;
  });
}
