package edu.ieu.gpaplanner.term;

import java.math.BigDecimal;
import java.util.List;

import edu.ieu.gpaplanner.gpa.GpaCalculator;
import edu.ieu.gpaplanner.grade.LetterGrade;

/**
 * Dönem bilgisi, dönem ortalaması ve o dönemin dersleri.
 */
public record TermResponse(
        Long id,
        int academicYear,
        Season season,
        String label,
        BigDecimal gpa,
        int countedEcts,
        List<GradeResponse> grades
) {

    public record GradeResponse(Long id, String courseCode, String courseName, int ects, LetterGrade grade) {

        static GradeResponse from(GradeEntry e) {
            return new GradeResponse(e.getId(), e.getCourseCode(), e.getCourseName(), e.getEcts(), e.getGrade());
        }
    }

    static TermResponse from(Term term) {
        GpaCalculator.Result result = GpaCalculator.termGpa(
                term.getGrades().stream().map(GradeEntry::toAttempt).toList());
        return new TermResponse(
                term.getId(),
                term.getAcademicYear(),
                term.getSeason(),
                term.label(),
                result.gpa(),
                result.countedEcts(),
                term.getGrades().stream().map(GradeResponse::from).toList());
    }
}
