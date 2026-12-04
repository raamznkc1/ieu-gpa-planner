package edu.ieu.gpaplanner.gpa;

import java.math.BigDecimal;
import java.util.List;

/**
 * GNO özeti: genel ortalama, mezuniyet ilerlemesi ve plandaki her dönemin ortalaması (DNO) ile o döneme kadarki GNO'su.
 *
 * @param completedEcts geçilen derslerin AKTS toplamı (her dersin en son alınışı; AA–DD, S, EX)
 * @param requiredEcts  mezuniyet için gereken AKTS (lisans: 240)
 */
public record GpaSummary(BigDecimal cumulativeGpa, int countedEcts, int completedEcts, int requiredEcts,
        List<TermGpa> terms) {

    /** İEÜ lisans programlarında mezuniyet için gereken AKTS. */
    public static final int REQUIRED_ECTS = 240;

    /** @param semester müfredat dönemi (1–8, ek dönemler 9+) */
    public record TermGpa(int semester, String label, BigDecimal termGpa, int termEcts, BigDecimal cumulativeGpa) {
    }
}
