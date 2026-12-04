package edu.ieu.gpaplanner.gpa;

import java.math.BigDecimal;
import java.util.List;

/**
 * GNO özeti: genel ortalama ve plandaki her dönemin ortalaması (DNO) ile o döneme kadarki GNO'su.
 */
public record GpaSummary(BigDecimal cumulativeGpa, int countedEcts, List<TermGpa> terms) {

    /** @param semester müfredat dönemi (1–8, ek dönemler 9+) */
    public record TermGpa(int semester, String label, BigDecimal termGpa, int termEcts, BigDecimal cumulativeGpa) {
    }
}
