package edu.ieu.gpaplanner.term;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Dönem oluştururken / güncellerken gönderilen veri.
 * Örnek: {@code {"academicYear": 2025, "season": "FALL"}} → 2025-2026 Güz.
 */
public record TermRequest(
        @NotNull(message = "Akademik yıl zorunludur")
        @Min(value = 1990, message = "Akademik yıl 1990'dan küçük olamaz")
        @Max(value = 2100, message = "Akademik yıl 2100'den büyük olamaz")
        Integer academicYear,

        @NotNull(message = "Dönem zorunludur (FALL, SPRING, SUMMER)")
        Season season
) {
}
