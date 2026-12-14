package edu.ieu.gpaplanner.plan;

import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import edu.ieu.gpaplanner.curriculum.CourseType;
import edu.ieu.gpaplanner.curriculum.Curriculum;
import edu.ieu.gpaplanner.curriculum.CurriculumCourse;
import edu.ieu.gpaplanner.curriculum.PoolCourse;

/**
 * Aynı bölümde müfredat ya da alan değişince satırların yeni müfredata nasıl geçeceği.
 *
 * <p>Satırlar silinip yeniden oluşturulmaz, yeni yerine bağlanır: sınav, devamsızlık ve not hesabı kayıtları
 * ders satırına bağlıdır. Sıra: zorunlu dersler ders koduyla, seçmeli/GEC yerleri yer koduyla, yerini bulamayan
 * dersler havuzunda bulundukları boş yerle eşleşir. Açıkta kalan, durumu girilmiş müfredat satırı ek derse döner;
 * boş olanı silinir. Ek dersler her durumda kalır.
 */
final class CurriculumSwitch {

    private final StudyPlan plan;
    private final List<CurriculumCourse> slots;
    /** {@code slots} ile aynı sırada; {@code null}: o yere yeni, boş satır açılır. */
    private final PlanCourse[] filled;
    private final Set<PlanCourse> used = Collections.newSetFromMap(new IdentityHashMap<>());
    private final Set<String> placedCodes = new HashSet<>();

    private CurriculumSwitch(StudyPlan plan, Curriculum next) {
        this.plan = plan;
        this.slots = next.getCourses();
        this.filled = new PlanCourse[slots.size()];
    }

    /**
     * Geçişi hesaplar; hiçbir şeyi değiştirmez.
     *
     * @param previous planın şimdiki müfredatı; veriden kaldırılmışsa {@code null}
     */
    static CurriculumSwitch plan(StudyPlan plan, Curriculum previous, Curriculum next) {
        CurriculumSwitch result = new CurriculumSwitch(plan, next);
        result.matchCompulsory();
        result.matchSlots(previous, next);
        result.matchPools(next);
        return result;
    }

    /** Durumu girilmiş olanlar önce, sonra müfredat satırları, sonra erken dönem. */
    private static final Comparator<PlanCourse> PREFERENCE = Comparator
            .<PlanCourse, Boolean>comparing(c -> !hasProgress(c))
            .thenComparing(c -> !c.isCurriculumRow())
            .thenComparingInt(PlanCourse::getSemester)
            .thenComparingInt(PlanCourse::getPosition);

    private static boolean hasProgress(PlanCourse c) {
        return c.getStatus() != PlanStatus.NOT_TAKEN;
    }

    private void matchCompulsory() {
        for (int i = 0; i < slots.size(); i++) {
            CurriculumCourse slot = slots.get(i);
            if (slot.getType() != CourseType.COMPULSORY) {
                continue;
            }
            int index = i;
            plan.getCourses().stream()
                    .filter(c -> !used.contains(c) && c.getCourseCode().equals(slot.getCode()))
                    .min(PREFERENCE)
                    .ifPresent(c -> place(index, c));
        }
    }

    private void matchSlots(Curriculum previous, Curriculum next) {
        Map<String, Set<String>> before = pools(previous);
        Map<String, Set<String>> after = pools(next);
        for (int i = 0; i < slots.size(); i++) {
            CurriculumCourse slot = slots.get(i);
            if (slot.getType() == CourseType.COMPULSORY) {
                continue;
            }
            int index = i;
            plan.getCourses().stream()
                    .filter(c -> !used.contains(c) && c.isEditable() && slot.getCode().equals(c.getSlotCode()))
                    // Seçilen ders eski havuzdaysa yeni havuzda da olmalı; elle yazılan ders yerinde kalır
                    .filter(c -> !isChosen(c) || !placedCodes.contains(c.getCourseCode())
                            && (!offers(before, c.getPoolKey(), c.getCourseCode())
                                    || offers(after, slot.getPoolKey(), c.getCourseCode())))
                    .min(PREFERENCE)
                    .ifPresent(c -> place(index, c));
        }
    }

    private void matchPools(Curriculum next) {
        Map<String, Set<String>> after = pools(next);
        List<PlanCourse> waiting = plan.getCourses().stream()
                .filter(c -> !used.contains(c) && hasProgress(c))
                .sorted(PREFERENCE)
                .toList();
        for (PlanCourse c : waiting) {
            if (placedCodes.contains(c.getCourseCode())) {
                continue; // tekrar: ilk alınış yerinde, bu ek ders kalır
            }
            int best = -1;
            for (int i = 0; i < slots.size(); i++) {
                CurriculumCourse slot = slots.get(i);
                if (slot.getType() == CourseType.COMPULSORY || (filled[i] != null && hasProgress(filled[i]))
                        || !offers(after, slot.getPoolKey(), c.getCourseCode())) {
                    continue;
                }
                if (best < 0 || (slot.getSemester() == c.getSemester()
                        && slots.get(best).getSemester() != c.getSemester())) {
                    best = i;
                }
            }
            if (best >= 0) {
                if (filled[best] != null) {
                    used.remove(filled[best]);
                }
                place(best, c);
            }
        }
    }

    private void place(int index, PlanCourse course) {
        filled[index] = course;
        used.add(course);
        placedCodes.add(course.getCourseCode());
    }

    /** Seçmeli/GEC yerine gerçek bir ders seçilmiş mi? */
    private static boolean isChosen(PlanCourse c) {
        return c.isCurriculumRow() && !c.getCourseCode().equals(c.getSlotCode());
    }

    private static Map<String, Set<String>> pools(Curriculum curriculum) {
        Map<String, Set<String>> pools = new HashMap<>();
        if (curriculum != null) {
            for (PoolCourse p : curriculum.getPoolCourses()) {
                pools.computeIfAbsent(p.getPoolKey(), key -> new HashSet<>()).add(p.getCode());
            }
        }
        return pools;
    }

    private static boolean offers(Map<String, Set<String>> pools, String key, String code) {
        return pools.getOrDefault(key, Set.of()).contains(code);
    }

    /** Durumu girilmiş, yeni müfredatta yerine oturan ders sayısı. */
    int carried() {
        int count = 0;
        for (PlanCourse c : filled) {
            if (c != null && hasProgress(c)) {
                count++;
            }
        }
        return count;
    }

    /** Yeni müfredatta yeri olmadığı için ek derse dönecek satırlar. */
    List<PlanCourse> becomingExtra() {
        return plan.getCourses().stream()
                .filter(c -> c.isCurriculumRow() && !used.contains(c) && hasProgress(c))
                .sorted(PREFERENCE)
                .toList();
    }

    void apply() {
        becomingExtra().forEach(PlanCourse::makeExtra);
        for (PlanCourse c : List.copyOf(plan.getCourses())) {
            if (c.isCurriculumRow() && !used.contains(c)) {
                plan.removeCourse(c);
            }
        }
        List<PlanCourse> extras = plan.getCourses().stream()
                .filter(c -> !used.contains(c))
                .sorted(Comparator.comparingInt(PlanCourse::getSemester).thenComparingInt(PlanCourse::getPosition))
                .toList();

        Map<Integer, Integer> positions = new HashMap<>();
        for (int i = 0; i < slots.size(); i++) {
            CurriculumCourse slot = slots.get(i);
            PlanCourse course = filled[i];
            if (course == null) {
                plan.addCourse(PlanCourse.fromCurriculum(slot.getSemester(), next(positions, slot.getSemester()),
                        slot.getCode(), slot.getName(), slot.getEcts(), slot.getType(), slot.getPoolKey()));
                continue;
            }
            boolean keepCourse = isChosen(course) && slot.getType() != CourseType.COMPULSORY
                    || course.isFromTranscript()
                    || !course.isCurriculumRow() && slot.getType() != CourseType.COMPULSORY;
            course.assignSlot(slot.getCode(), slot.getType(), slot.getPoolKey());
            if (!keepCourse) {
                course.setCourse(slot.getCode(), slot.getName(), slot.getEcts());
            }
            // Alınan ya da alınmakta olan ders, gerçekten alındığı dönemde kalır
            int semester = hasProgress(course) ? course.getSemester() : slot.getSemester();
            course.moveTo(semester, next(positions, semester));
        }
        for (PlanCourse c : extras) {
            c.moveTo(c.getSemester(), next(positions, c.getSemester()));
        }
    }

    private static int next(Map<Integer, Integer> positions, int semester) {
        return positions.merge(semester, 1, Integer::sum) - 1;
    }
}
