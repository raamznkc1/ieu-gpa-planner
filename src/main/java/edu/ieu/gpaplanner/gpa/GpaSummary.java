package edu.ieu.gpaplanner.gpa;

import java.math.BigDecimal;
import java.util.List;

/**
 * GNO özeti: genel ortalama, mezuniyet ilerlemesi ve plandaki her dönemin ortalaması (DNO) ile o döneme kadarki GNO'su.
 *
 * @param completedEcts geçilen derslerin AKTS toplamı (her dersin en son alınışı; AA–DD, S, EX)
 * @param requiredEcts  mezuniyet için gereken AKTS: planın müfredatındaki resmi toplam (plan yoksa 0)
 * @param termCount     müfredatın dönem sayısı (plan yoksa 0)
 */
public record GpaSummary(BigDecimal cumulativeGpa, int countedEcts, int completedEcts, int requiredEcts, int termCount,
        List<TermGpa> terms) {

    /** @param semester müfredat dönemi (müfredat dönemlerinden sonrakiler ek dönemdir) */
    public record TermGpa(int semester, String label, BigDecimal termGpa, int termEcts, BigDecimal cumulativeGpa) {
    }
}
