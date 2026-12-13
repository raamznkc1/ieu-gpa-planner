import { getLang } from './i18n';
import { t } from './i18n';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError } from './api';
import { connectTarget } from './target';
import {
  curriculumCatalog,
  slotData as toSlotData,
  type CatalogCourse,
  type DepartmentSummary,
  type GpaSummary,
  type Plan,
  type SlotData,
} from './types';

/** Giriş yapan kullanıcı (sunucudaki /api/auth/me). */
export interface Me {
  id: number;
  email: string;
  displayName: string | null;
  admin: boolean;
  /** Kayıt olmadan deneyen misafir. */
  guest?: boolean;
  /** Hesapta kayıtlı hedef GNO. */
  targetGpa?: number | null;
  /** Ürün turu görüldü mü (misafirde tarayıcıda tutulur). */
  tourSeen?: boolean;
}

export interface PlanData {
  /** undefined = yükleniyor, null = henüz bölüm seçilmedi. */
  plan: Plan | null | undefined;
  summary: GpaSummary | null;
  departments: DepartmentSummary[];
  /** Seçili programın aranabilir dersleri ("Ders ekle" ve arama için). */
  catalog: CatalogCourse[];
  /** Seçmeli/GEC yerleri için havuzlar. */
  slots: SlotData | undefined;
  me: Me | null;
  setMe: (me: Me) => void;
  /** Kullanıcının açtığı ek dönemler (9+), henüz dersi olmasa da gösterilir. */
  lastSemester: number;
  setLastSemester: (update: (last: number) => number) => void;
  error: string | null;
  clearError: () => void;
  reload: () => Promise<void>;
  /** Bir işlemi çalıştırır, hatayı gösterir, sonra verileri yeniler. Başarılıysa true döner. */
  run: (action: () => Promise<unknown>) => Promise<boolean>;
}

const PlanDataContext = createContext<PlanData | null>(null);

/** Planın bölüm adı geçerli dilde (İngilizcede müfredat verisindeki İngilizce ad). */
export function useDepartmentName(): string {
  const { plan, departments } = usePlanData();
  if (!plan) return '';
  if (getLang() === 'tr') return plan.departmentName;
  return departments.find((d) => d.code === plan.departmentCode)?.nameEn ?? plan.departmentName;
}

export function usePlanData(): PlanData {
  const data = useContext(PlanDataContext);
  if (!data) throw new Error('usePlanData, PlanDataProvider içinde kullanılmalı');
  return data;
}

/** Plan, GNO özeti, bölümler ve kullanıcı bilgisi: bütün sayfalar aynı veriyi paylaşır. */
export function PlanDataProvider({ children }: { children: ReactNode }) {
  const [plan, setPlan] = useState<Plan | null | undefined>(undefined);
  const [summary, setSummary] = useState<GpaSummary | null>(null);
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [catalog, setCatalog] = useState<CatalogCourse[]>([]);
  const [slots, setSlots] = useState<SlotData | undefined>(undefined);
  const [me, setMe] = useState<Me | null>(null);
  const [lastSemester, setLastSemesterState] = useState(8);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [p, s] = await Promise.all([api.getPlan(), api.gpa()]);
    setPlan(p);
    setSummary(s);
  }, []);

  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      setError(null);
      let ok = true;
      try {
        await action();
      } catch (err) {
        ok = false;
        if (err instanceof ApiError) {
          const fields = Object.values(err.fieldErrors);
          setError(fields.length > 0 ? fields.join(' · ') : err.message);
        } else {
          setError(t('Sunucuya ulaşılamadı'));
        }
      }
      await reload().catch(() => undefined);
      return ok;
    },
    [reload],
  );

  useEffect(() => {
    reload().catch(() => setError(t('Veriler yüklenemedi')));
    api
      .listCurricula()
      .then(setDepartments)
      .catch(() => setError(t('Bölümler yüklenemedi')));
    api
      .me()
      .then(setMe)
      .catch(() => undefined);
  }, [reload]);

  // Hedef GNO: kayıtlı kullanıcıda hesapta durur (yalnızca hesap değişince yeniden bağlanır)
  const accountId = me?.id;
  useEffect(() => (me ? connectTarget(me) : undefined), [accountId]);

  // Program değişince aranabilir ders listesini yükle
  const programKey = plan ? `${plan.departmentCode}/${plan.curriculumCode}` : null;
  useEffect(() => {
    if (!programKey) return;
    const [department, curriculum] = programKey.split('/');
    api
      .getCurriculum(department, curriculum)
      .then((detail) => {
        setCatalog(curriculumCatalog(detail));
        setSlots(toSlotData(detail));
      })
      .catch(() => {
        setCatalog([]);
        setSlots(undefined);
      });
  }, [programKey]);

  const value = useMemo<PlanData>(
    () => ({
      plan,
      summary,
      departments,
      catalog,
      slots,
      me,
      setMe,
      lastSemester,
      setLastSemester: (update) => setLastSemesterState(update),
      error,
      clearError: () => setError(null),
      reload,
      run,
    }),
    [plan, summary, departments, catalog, slots, me, lastSemester, error, reload, run],
  );

  return <PlanDataContext.Provider value={value}>{children}</PlanDataContext.Provider>;
}
