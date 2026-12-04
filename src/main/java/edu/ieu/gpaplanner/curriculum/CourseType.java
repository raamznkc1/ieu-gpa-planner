package edu.ieu.gpaplanner.curriculum;

/** Müfredattaki bir satırın türü. */
public enum CourseType {
    /** Zorunlu ders. */
    COMPULSORY,
    /** Seçmeli ders yeri (ELEC 001, TMD 001 ...); asıl ders bir havuzdan seçilir. */
    ELECTIVE,
    /** Genel eğitim (GEC/GED) havuzu yeri (POOL 003 ...); asıl ders havuzdan seçilir. */
    POOL
}
