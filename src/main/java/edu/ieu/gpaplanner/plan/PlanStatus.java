package edu.ieu.gpaplanner.plan;

/** Bir dersin öğrenci açısından durumu. */
public enum PlanStatus {
    /** Aldım: ders tamamlandı; notu girilebilir. */
    TAKEN,
    /** Alıyorum: ders bu dönem devam ediyor; ortalamaya girmez. */
    IN_PROGRESS,
    /** Almadım: henüz alınmadı; ortalamaya girmez. */
    NOT_TAKEN
}
