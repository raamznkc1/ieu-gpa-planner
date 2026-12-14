package edu.ieu.gpaplanner.plan;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import edu.ieu.gpaplanner.curriculum.Curriculum;
import edu.ieu.gpaplanner.curriculum.CurriculumCourse;
import edu.ieu.gpaplanner.curriculum.CurriculumService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Plan, ders satırlarını müfredattan kopyalar; müfredat verisindeki tekrarlar düzeltilince eski planlardaki
 * fazla kopyalar açılışta silinir. Yalnızca dokunulmamış satırlar silinir: "Almadım", notsuz, yerine ders ya da
 * S/U seçilmemiş.
 */
@Component
public class DuplicateRowCleaner {

    private static final Logger log = LoggerFactory.getLogger(DuplicateRowCleaner.class);

    private final StudyPlanRepository plans;
    private final CurriculumService curricula;

    public DuplicateRowCleaner(StudyPlanRepository plans, CurriculumService curricula) {
        this.plans = plans;
        this.curricula = curricula;
    }

    /** Temizlenen plan ve silinen satır sayısı. */
    public record Result(int plans, int rows) {
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public Result clean() {
        int cleanedPlans = 0;
        int removed = 0;
        for (StudyPlan plan : plans.findAll()) {
            List<PlanCourse> surplus = curricula.findListed(plan.getDepartmentCode(), plan.getCurriculumCode())
                    .filter(Curriculum::isAvailable)
                    .map(c -> surplusRows(plan, c))
                    .orElse(List.of());
            surplus.forEach(plan::removeCourse);
            if (!surplus.isEmpty()) {
                cleanedPlans++;
                removed += surplus.size();
            }
        }
        log.info("Çift ders satırı temizliği: {} planda {} satır silindi", cleanedPlans, removed);
        return new Result(cleanedPlans, removed);
    }

    /** Planda müfredattakinden fazla bulunan müfredat satırlarının silinebilir olanları. */
    private static List<PlanCourse> surplusRows(StudyPlan plan, Curriculum curriculum) {
        Map<String, Long> expected = curriculum.getCourses().stream()
                .collect(Collectors.groupingBy(CurriculumCourse::getCode, Collectors.counting()));
        // Dönemden bağımsız sayılır: transkript bir dersi başka döneme taşımış olabilir
        Map<String, List<PlanCourse>> rows = plan.getCourses().stream()
                .filter(PlanCourse::isCurriculumRow)
                .collect(Collectors.groupingBy(PlanCourse::getSlotCode));

        List<PlanCourse> surplus = new ArrayList<>();
        rows.forEach((slot, copies) -> {
            long wanted = expected.getOrDefault(slot, 0L);
            if (wanted == 0 || copies.size() <= wanted) {
                return;
            }
            copies.stream()
                    .filter(DuplicateRowCleaner::isUntouched)
                    .sorted(Comparator.comparingInt(PlanCourse::getPosition).reversed())
                    .limit(copies.size() - wanted)
                    .forEach(surplus::add);
        });
        return surplus;
    }

    private static boolean isUntouched(PlanCourse c) {
        return c.getStatus() == PlanStatus.NOT_TAKEN && c.getGrade() == null && c.getPassFail() == null
                && c.getCourseCode().equals(c.getSlotCode());
    }
}
