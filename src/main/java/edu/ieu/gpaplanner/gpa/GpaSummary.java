package edu.ieu.gpaplanner.gpa;

import java.math.BigDecimal;
import java.util.List;

/**
 * GNO özeti: genel ortalama ve her dönemin dönem ortalaması (DNO) ile o döneme kadarki GNO'su.
 */
public record GpaSummary(BigDecimal cumulativeGpa, int countedEcts, List<TermGpa> terms) {

    public record TermGpa(Long termId, String label, BigDecimal termGpa, int termEcts, BigDecimal cumulativeGpa) {
    }
}
