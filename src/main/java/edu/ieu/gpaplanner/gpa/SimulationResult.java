package edu.ieu.gpaplanner.gpa;

import java.math.BigDecimal;
import java.util.List;

/**
 * Simülasyon sonucu: şimdiki GNO, varsayımsal notlarla GNO ve aradaki fark.
 * Ortalama hesaplanamıyorsa (hiç not yoksa) ilgili alanlar {@code null} olur.
 * Çok dönemli istekte {@code terms} her dönemin DNO'sunu ve o dönem sonundaki GNO'yu verir.
 */
public record SimulationResult(
        BigDecimal currentGpa,
        int currentEcts,
        BigDecimal simulatedGpa,
        int simulatedEcts,
        BigDecimal difference,
        List<TermResult> terms
) {

    public SimulationResult(BigDecimal currentGpa, int currentEcts, BigDecimal simulatedGpa, int simulatedEcts,
            BigDecimal difference) {
        this(currentGpa, currentEcts, simulatedGpa, simulatedEcts, difference, null);
    }

    /** Notlu dersi olmayan dönemde DNO ve GNO null olur. */
    public record TermResult(int semester, BigDecimal termGpa, int termEcts, BigDecimal cumulativeGpa) {
    }
}
