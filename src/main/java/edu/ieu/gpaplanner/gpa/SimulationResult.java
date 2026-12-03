package edu.ieu.gpaplanner.gpa;

import java.math.BigDecimal;

/**
 * Simülasyon sonucu: şimdiki GNO, varsayımsal notlarla GNO ve aradaki fark.
 * Ortalama hesaplanamıyorsa (hiç not yoksa) ilgili alanlar {@code null} olur.
 */
public record SimulationResult(
        BigDecimal currentGpa,
        int currentEcts,
        BigDecimal simulatedGpa,
        int simulatedEcts,
        BigDecimal difference
) {
}
