package edu.ieu.gpaplanner.gpa;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.TreeMap;

import edu.ieu.gpaplanner.common.CourseCodes;
import edu.ieu.gpaplanner.curriculum.UngradedCourses;
import edu.ieu.gpaplanner.gpa.GpaCalculator.Attempt;
import edu.ieu.gpaplanner.plan.PlanCourse;
import edu.ieu.gpaplanner.plan.PlanService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Plandaki "Aldım" derslerinden GNO özetini çıkarır ve "ya şu notları alırsam" simülasyonunu yapar.
 * Dönem sırası müfredat dönemidir (1, 2, ...): sonraki döneme eklenen tekrar "en son alınış" sayılır.
 */
@Service
@Transactional(readOnly = true)
public class GpaService {

    private final PlanService planService;

    private final UngradedCourses ungraded;

    public GpaService(PlanService planService, UngradedCourses ungraded) {
        this.ungraded = ungraded;
        this.planService = planService;
    }

    public GpaSummary summary() {
        TreeMap<Integer, List<Attempt>> bySemester = new TreeMap<>();
        for (PlanCourse c : planService.findCourses()) {
            List<Attempt> semester = bySemester.computeIfAbsent(c.getSemester(), s -> new ArrayList<>());
            Attempt attempt = c.toAttempt();
            if (isGraded(attempt)) {
                semester.add(attempt);
            }
        }

        List<Attempt> soFar = new ArrayList<>();
        List<GpaSummary.TermGpa> perSemester = new ArrayList<>();
        bySemester.forEach((semester, attempts) -> {
            soFar.addAll(attempts);
            GpaCalculator.Result term = GpaCalculator.termGpa(attempts);
            // Hiç notlu dersi olmayan dönemin "o döneme kadarki GNO"su gösterilmez (grafikte boşluk)
            BigDecimal cumulative = term.gpa() == null ? null : GpaCalculator.cumulativeGpa(soFar).gpa();
            perSemester.add(new GpaSummary.TermGpa(semester, semester + ". Dönem", term.gpa(), term.countedEcts(),
                    cumulative));
        });

        GpaCalculator.Result overall = GpaCalculator.cumulativeGpa(soFar);
        return new GpaSummary(overall.gpa(), overall.countedEcts(), GpaCalculator.completedEcts(soFar),
                GpaSummary.REQUIRED_ECTS, perSemester);
    }

    /**
     * Yalnızca notu girilmiş "Aldım" satırları bir alınıştır. "Almadım"/"Alıyorum" satırları (ve notsuz "Aldım")
     * sayılmaz; yoksa sonraki dönemde duran notsuz satır, dersin daha önceki notunu "en son alınış" diye gölgeler.
     */
    private static boolean isGraded(Attempt attempt) {
        return attempt.grade() != null;
    }

    /**
     * Varsayımsal dersler, plandaki tüm dönemlerden sonra alınmış gibi eklenir.
     * Böylece daha önce alınmış bir ders girilirse "tekrar" sayılır ve eski notun yerine geçer.
     */
    public SimulationResult simulate(SimulationRequest request) {
        List<PlanCourse> courses = planService.findCourses();
        List<Attempt> existing = courses.stream().map(PlanCourse::toAttempt).filter(GpaService::isGraded).toList();
        int nextOrder = courses.stream().mapToInt(PlanCourse::getSemester).max().orElse(0) + 1;

        List<Attempt> withSimulated = new ArrayList<>(existing);
        Set<String> noGrade = ungraded.codes(); // stajlar simülasyona girmez
        request.courses().stream()
                .filter(c -> !noGrade.contains(CourseCodes.normalize(c.courseCode())))
                .forEach(c -> withSimulated.add(new Attempt(
                        CourseCodes.normalize(c.courseCode()), c.ects(), c.grade(), nextOrder)));

        GpaCalculator.Result current = GpaCalculator.cumulativeGpa(existing);
        GpaCalculator.Result simulated = GpaCalculator.cumulativeGpa(withSimulated);
        BigDecimal difference = current.gpa() == null || simulated.gpa() == null
                ? null
                : simulated.gpa().subtract(current.gpa());
        return new SimulationResult(current.gpa(), current.countedEcts(),
                simulated.gpa(), simulated.countedEcts(), difference);
    }
}
