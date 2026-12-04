package edu.ieu.gpaplanner.gpa;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;

import edu.ieu.gpaplanner.gpa.GpaCalculator.Attempt;
import edu.ieu.gpaplanner.gpa.GpaCalculator.Result;
import edu.ieu.gpaplanner.grade.LetterGrade;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;

class GpaCalculatorTest {

    private static Attempt a(String code, int ects, LetterGrade grade, int term) {
        return new Attempt(code, ects, grade, term);
    }

    @ParameterizedTest
    @CsvSource({"AA,4.00", "BA,3.50", "BB,3.00", "CB,2.50", "CC,2.00",
            "DC,1.50", "DD,1.00", "FD,0.50", "FF,0.00", "NA,0.00"})
    void gradeScale(LetterGrade grade, String expected) {
        Result r = GpaCalculator.cumulativeGpa(List.of(a("X 101", 5, grade, 1)));
        assertThat(r.gpa()).isEqualByComparingTo(expected);
        assertThat(r.countedEcts()).isEqualTo(5);
    }

    @ParameterizedTest
    @EnumSource(value = LetterGrade.class, names = {"W", "S", "U", "EX", "I"})
    void nonGpaGradesAreIgnored(LetterGrade grade) {
        Result r = GpaCalculator.cumulativeGpa(List.of(
                a("SE 115", 6, LetterGrade.BB, 1),
                a("X 101", 10, grade, 1)));
        assertThat(r.gpa()).isEqualByComparingTo("3.00");
        assertThat(r.countedEcts()).isEqualTo(6);
    }

    @Test
    void naCountsAsZero() {
        Result r = GpaCalculator.cumulativeGpa(List.of(
                a("A 1", 5, LetterGrade.AA, 1),
                a("B 1", 5, LetterGrade.NA, 1)));
        assertThat(r.gpa()).isEqualByComparingTo("2.00");
        assertThat(r.countedEcts()).isEqualTo(10);
    }

    @Test
    void ectsWeightedAndRounded() {
        // (4.0*7 + 2.5*6 + 1.0*5) / 18 = 48 / 18 = 2.666… → 2.67
        Result r = GpaCalculator.cumulativeGpa(List.of(
                a("SE 115", 7, LetterGrade.AA, 1),
                a("MATH 153", 6, LetterGrade.CB, 1),
                a("PHYS 100", 5, LetterGrade.DD, 1)));
        assertThat(r.gpa()).isEqualByComparingTo("2.67");
        assertThat(r.countedEcts()).isEqualTo(18);
    }

    @Test
    void repeatedCourseUsesLatestGradeEvenIfLower() {
        List<Attempt> attempts = List.of(
                a("MATH 153", 6, LetterGrade.BB, 3),  // son alınış (daha düşük olsa bile bu sayılır)
                a("MATH 153", 6, LetterGrade.AA, 1),
                a("SE 115", 6, LetterGrade.AA, 1));
        Result r = GpaCalculator.cumulativeGpa(attempts);
        assertThat(r.gpa()).isEqualByComparingTo("3.50");
        assertThat(r.countedEcts()).isEqualTo(12);
    }

    @Test
    void repeatedCourseReplacesFailingGrade() {
        Result r = GpaCalculator.cumulativeGpa(List.of(
                a("MATH 153", 6, LetterGrade.FF, 1),
                a("MATH 153", 6, LetterGrade.CC, 2)));
        assertThat(r.gpa()).isEqualByComparingTo("2.00");
        assertThat(r.countedEcts()).isEqualTo(6);
    }

    @Test
    void latestAttemptWithdrawnRemovesCourseFromGpa() {
        Result r = GpaCalculator.cumulativeGpa(List.of(
                a("MATH 153", 6, LetterGrade.FF, 1),
                a("MATH 153", 6, LetterGrade.W, 2),
                a("SE 115", 6, LetterGrade.BB, 1)));
        assertThat(r.gpa()).isEqualByComparingTo("3.00");
    }

    @Test
    void completedEctsCountsLatestPassingAttempts() {
        int completed = GpaCalculator.completedEcts(List.of(
                a("MATH 153", 6, LetterGrade.FF, 1),
                a("MATH 153", 6, LetterGrade.DD, 3),   // tekrarda geçti: sayılır
                a("PHYS 100", 6, LetterGrade.CC, 1),
                a("PHYS 100", 6, LetterGrade.FD, 3),   // tekrarda kaldı: sayılmaz
                a("IUE 100", 1, LetterGrade.S, 1),     // yeterli
                a("ENG 101", 4, LetterGrade.EX, 1),    // muaf
                a("SE 115", 6, LetterGrade.W, 1),      // çekildi
                a("CE 221", 6, LetterGrade.NA, 2),     // devamsız
                a("HIST 100", 2, LetterGrade.U, 1)));  // yetersiz
        assertThat(completed).isEqualTo(6 + 1 + 4);
    }

    @ParameterizedTest
    @EnumSource(LetterGrade.class)
    void passingGrades(LetterGrade grade) {
        boolean expected = switch (grade.name()) {
            case "AA", "BA", "BB", "CB", "CC", "DC", "DD", "S", "EX" -> true;
            default -> false;
        };
        assertThat(grade.isPassing()).isEqualTo(expected);
    }

    @Test
    void termGpaCountsEveryCourseInTheTerm() {
        Result r = GpaCalculator.termGpa(List.of(
                a("A 1", 4, LetterGrade.AA, 2),
                a("B 1", 4, LetterGrade.CC, 2),
                a("C 1", 4, null, 2)));
        assertThat(r.gpa()).isEqualByComparingTo("3.00");
        assertThat(r.countedEcts()).isEqualTo(8);
    }

    @Test
    void emptyOrUngradedGivesNoGpa() {
        assertThat(GpaCalculator.cumulativeGpa(List.of()).gpa()).isNull();
        Result r = GpaCalculator.cumulativeGpa(List.of(a("A 1", 5, null, 1)));
        assertThat(r.gpa()).isNull();
        assertThat(r.countedEcts()).isZero();
    }

    @Test
    void pointsAreExact() {
        assertThat(LetterGrade.BA.points()).isEqualTo(new BigDecimal("3.50"));
        assertThat(LetterGrade.W.points()).isNull();
    }
}
