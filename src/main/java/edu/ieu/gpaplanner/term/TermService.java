package edu.ieu.gpaplanner.term;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import edu.ieu.gpaplanner.common.ConflictException;
import edu.ieu.gpaplanner.common.NotFoundException;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Dönem ve not kayıtlarıyla ilgili iş kuralları.
 */
@Service
@Transactional
public class TermService {

    private final TermRepository terms;
    private final GradeEntryRepository grades;
    private final CurrentUser currentUser;

    public TermService(TermRepository terms, GradeEntryRepository grades, CurrentUser currentUser) {
        this.terms = terms;
        this.grades = grades;
        this.currentUser = currentUser;
    }

    /** Giriş yapan kullanıcının tüm dönemleri, eskiden yeniye sıralı (notlarıyla birlikte). */
    @Transactional(readOnly = true)
    public List<Term> findAllTerms() {
        return terms.findAllByOwner(currentUser.get()).stream()
                .sorted(Comparator.comparingInt(Term::order))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TermResponse> list() {
        return findAllTerms().stream().map(TermResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public TermResponse get(Long id) {
        return TermResponse.from(getTerm(id));
    }

    public TermResponse create(TermRequest request) {
        AppUser owner = currentUser.get();
        if (terms.existsByOwnerAndAcademicYearAndSeason(owner, request.academicYear(), request.season())) {
            throw new ConflictException("Bu dönem zaten var");
        }
        return TermResponse.from(terms.save(new Term(owner, request.academicYear(), request.season())));
    }

    public TermResponse update(Long id, TermRequest request) {
        Term term = getTerm(id);
        if (terms.existsByOwnerAndAcademicYearAndSeasonAndIdNot(
                term.getOwner(), request.academicYear(), request.season(), id)) {
            throw new ConflictException("Bu dönem zaten var");
        }
        term.setAcademicYear(request.academicYear());
        term.setSeason(request.season());
        return TermResponse.from(term);
    }

    public void delete(Long id) {
        terms.delete(getTerm(id));
    }

    public TermResponse.GradeResponse addGrade(Long termId, GradeRequest request) {
        Term term = getTerm(termId);
        String code = normalizeCode(request.courseCode());
        ensureCodeUnique(term, code, null);
        GradeEntry entry = new GradeEntry(code, request.courseName().trim(), request.ects(), request.grade());
        term.addGrade(entry);
        return TermResponse.GradeResponse.from(grades.save(entry));
    }

    public TermResponse.GradeResponse updateGrade(Long termId, Long gradeId, GradeRequest request) {
        Term term = getTerm(termId);
        GradeEntry entry = getGrade(term, gradeId);
        String code = normalizeCode(request.courseCode());
        ensureCodeUnique(term, code, gradeId);
        entry.setCourseCode(code);
        entry.setCourseName(request.courseName().trim());
        entry.setEcts(request.ects());
        entry.setGrade(request.grade());
        return TermResponse.GradeResponse.from(entry);
    }

    public void deleteGrade(Long termId, Long gradeId) {
        Term term = getTerm(termId);
        term.removeGrade(getGrade(term, gradeId));
    }

    /** Başkasına ait dönem "yok" gibi davranır (404), varlığı bile belli edilmez. */
    private Term getTerm(Long id) {
        return terms.findByIdAndOwner(id, currentUser.get())
                .orElseThrow(() -> new NotFoundException("Dönem bulunamadı: id=" + id));
    }

    private static GradeEntry getGrade(Term term, Long gradeId) {
        return term.getGrades().stream()
                .filter(g -> g.getId().equals(gradeId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Ders kaydı bulunamadı: id=" + gradeId));
    }

    private static void ensureCodeUnique(Term term, String code, Long exceptId) {
        boolean taken = term.getGrades().stream()
                .anyMatch(g -> g.getCourseCode().equals(code) && !g.getId().equals(exceptId));
        if (taken) {
            throw new ConflictException("Bu ders bu dönemde zaten var: " + code);
        }
    }

    /** " se  115 " -> "SE 115": boşlukları düzeltir, büyük harfe çevirir. */
    public static String normalizeCode(String code) {
        return code.trim().replaceAll("\\s+", " ").toUpperCase(Locale.ROOT);
    }
}
