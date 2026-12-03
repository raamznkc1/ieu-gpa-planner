package edu.ieu.gpaplanner.gpa;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import edu.ieu.gpaplanner.gpa.GpaCalculator.Attempt;
import edu.ieu.gpaplanner.term.GradeEntry;
import edu.ieu.gpaplanner.term.Term;
import edu.ieu.gpaplanner.term.TermService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Kayıtlı notlardan GNO özetini çıkarır ve "ya şu notları alırsam" simülasyonunu yapar.
 */
@Service
@Transactional(readOnly = true)
public class GpaService {

    private final TermService termService;

    public GpaService(TermService termService) {
        this.termService = termService;
    }

    public GpaSummary summary() {
        List<Term> terms = termService.findAllTerms();
        List<Attempt> soFar = new ArrayList<>();
        List<GpaSummary.TermGpa> perTerm = new ArrayList<>();
        for (Term term : terms) {
            List<Attempt> attempts = attemptsOf(term);
            soFar.addAll(attempts);
            GpaCalculator.Result termResult = GpaCalculator.termGpa(attempts);
            perTerm.add(new GpaSummary.TermGpa(term.getId(), term.label(),
                    termResult.gpa(), termResult.countedEcts(),
                    GpaCalculator.cumulativeGpa(soFar).gpa()));
        }
        GpaCalculator.Result overall = GpaCalculator.cumulativeGpa(soFar);
        return new GpaSummary(overall.gpa(), overall.countedEcts(), perTerm);
    }

    /**
     * Varsayımsal dersler, tüm kayıtlı dönemlerden sonra alınmış gibi eklenir.
     * Böylece daha önce alınmış bir ders girilirse "tekrar" sayılır ve eski notun yerine geçer.
     */
    public SimulationResult simulate(SimulationRequest request) {
        List<Attempt> existing = termService.findAllTerms().stream()
                .flatMap(t -> attemptsOf(t).stream())
                .toList();
        int nextOrder = existing.stream().mapToInt(Attempt::termOrder).max().orElse(0) + 1;

        List<Attempt> withSimulated = new ArrayList<>(existing);
        request.courses().forEach(c -> withSimulated.add(new Attempt(
                TermService.normalizeCode(c.courseCode()), c.ects(), c.grade(), nextOrder)));

        GpaCalculator.Result current = GpaCalculator.cumulativeGpa(existing);
        GpaCalculator.Result simulated = GpaCalculator.cumulativeGpa(withSimulated);
        BigDecimal difference = current.gpa() == null || simulated.gpa() == null
                ? null
                : simulated.gpa().subtract(current.gpa());
        return new SimulationResult(current.gpa(), current.countedEcts(),
                simulated.gpa(), simulated.countedEcts(), difference);
    }

    private static List<Attempt> attemptsOf(Term term) {
        return term.getGrades().stream().map(GradeEntry::toAttempt).toList();
    }
}
