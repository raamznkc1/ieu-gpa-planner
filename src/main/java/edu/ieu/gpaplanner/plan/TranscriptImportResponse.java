package edu.ieu.gpaplanner.plan;

import java.math.BigDecimal;
import java.util.List;

import edu.ieu.gpaplanner.grade.LetterGrade;

/**
 * Transkript önizlemesi: her dersin plana nereye yerleşeceği, üzerine yazılacak satırlar ve içe aktarmadan
 * sonraki GNO. Önizleme veritabanını değiştirmez.
 *
 * @param projectedGpa           içe aktarma uygulanırsa planın GNO'su (ortalamaya giren ders yoksa {@code null})
 * @param projectedCompletedEcts içe aktarma uygulanırsa geçilmiş AKTS
 * @param overwriteCount         notu/durumu değişecek mevcut satır sayısı
 * @param warnings               yerleştirilemeyen dersler (ör. aynı dönemde iki kez)
 */
public record TranscriptImportResponse(
        List<Placement> placements,
        BigDecimal projectedGpa,
        int projectedCompletedEcts,
        int overwriteCount,
        List<String> warnings
) {

    /** Dersin plandaki yeri. */
    public enum Kind {
        /** Müfredattaki zorunlu satır. */
        COMPULSORY,
        /** İkinci yabancı dil (SFL) satırı. */
        LANGUAGE,
        /** Seçmeli ya da GEC havuzu satırı. */
        POOL,
        /** Daha önceki bir dönemde de alınmış dersin tekrarı (ekstra satır). */
        RETAKE,
        /** Müfredatta yeri olmayan ders (ekstra satır). */
        EXTRA
    }

    /** Mevcut satırın içe aktarmadan önceki hâli (üzerine yazılacaksa). */
    public record Overwrite(PlanStatus status, LetterGrade grade, String courseCode) {
    }

    /**
     * @param sourceCode   transkriptteki ders kodu (zorunlu satırda "Y. Ders Kod" yüzünden {@code courseCode}'dan farklı olabilir)
     * @param slotCode     müfredat satırının kodu (ör. "SFL 1013", "ELEC 001", "SE 115"); ekstra satırda {@code null}
     * @param poolName     havuz satırında havuzun adı
     * @param fromSemester satır başka bir dönemden taşınacaksa eski dönemi
     */
    public record Placement(
            String sourceCode,
            int semester,
            String courseCode,
            String courseName,
            int ects,
            PlanStatus status,
            LetterGrade grade,
            Kind kind,
            String slotCode,
            String poolName,
            Integer fromSemester,
            Overwrite overwrite
    ) {
    }
}
