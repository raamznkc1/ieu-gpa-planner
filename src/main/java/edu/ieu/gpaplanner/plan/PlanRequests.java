package edu.ieu.gpaplanner.plan;

import java.util.List;

import edu.ieu.gpaplanner.grade.LetterGrade;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** /api/plan istek gövdeleri. */
public final class PlanRequests {

    /** Planın 1–8. dönemleri; 9–12 ek dönemler (uzayan öğrenim, tekrarlar). */
    public static final int MAX_SEMESTER = 12;

    static final int MIN_START_YEAR = 1990;
    static final int MAX_START_YEAR = 2100;
    static final String START_YEAR_MESSAGE = "Başlangıç yılı 1990 ile 2100 arasında olmalı";

    private PlanRequests() {
    }

    /** Bölüm ve öğretim programı seçimi. */
    public record ChooseCurriculum(
            @NotBlank(message = "Bölüm seçilmeli") String department,
            @NotBlank(message = "Müfredat yılı seçilmeli") String curriculum) {
    }

    /** Bir döneme ekstra ders ekleme. */
    public record AddCourse(
            @NotNull(message = "Dönem zorunludur")
            @Min(value = 1, message = "Dönem en az 1 olmalı")
            @Max(value = MAX_SEMESTER, message = "Dönem en fazla " + MAX_SEMESTER + " olabilir")
            Integer semester,

            @NotBlank(message = "Ders kodu boş olamaz")
            @Size(max = 20, message = "Ders kodu en fazla 20 karakter olabilir")
            String courseCode,

            @NotBlank(message = "Ders adı boş olamaz")
            @Size(max = 150, message = "Ders adı en fazla 150 karakter olabilir")
            String courseName,

            @NotNull(message = "AKTS zorunludur")
            @Min(value = 1, message = "AKTS en az 1 olmalı")
            @Max(value = 30, message = "AKTS en fazla 30 olabilir")
            Integer ects,

            PlanStatus status,
            LetterGrade grade) {
    }

    /**
     * Bir dersi güncelleme: durum ve not her zaman; kod/ad/AKTS yalnızca seçmeli/GEC yerlerinde ve
     * ekstra derslerde değiştirilebilir (gönderilmezse aynen kalır).
     */
    public record UpdateCourse(
            @NotNull(message = "Durum zorunludur") PlanStatus status,
            LetterGrade grade,

            @Size(max = 20, message = "Ders kodu en fazla 20 karakter olabilir")
            @Pattern(regexp = ".*\\S.*", message = "Ders kodu boş olamaz")
            String courseCode,

            @Size(max = 150, message = "Ders adı en fazla 150 karakter olabilir")
            @Pattern(regexp = ".*\\S.*", message = "Ders adı boş olamaz")
            String courseName,

            @Min(value = 1, message = "AKTS en az 1 olmalı")
            @Max(value = 30, message = "AKTS en fazla 30 olabilir")
            Integer ects,

            /* "Bu ders S/U ile notlanıyor" seçimi; gönderilmezse aynen kalır. */
            Boolean passFail) {
    }

    /** Transkriptten içe aktarma: yalnızca ders kodu, adı, AKTS, dönem ve not (PDF sunucuya gelmez). */
    /**
     * @param startYear transkriptin ilk (hazırlık dışı) Güz döneminin yılı; verilirse planın başlangıç yılı olur
     */
    public record ImportTranscript(
            @NotNull(message = "Ders listesi zorunludur")
            @Size(min = 1, max = 150, message = "Transkriptte 1 ile 150 arasında ders olmalı")
            List<@Valid @NotNull ImportCourse> courses,
            @Min(value = MIN_START_YEAR, message = START_YEAR_MESSAGE)
            @Max(value = MAX_START_YEAR, message = START_YEAR_MESSAGE)
            Integer startYear) {
    }

    /** Planın başlangıç yılı; {@code null} siler. */
    public record StartYear(
            @Min(value = MIN_START_YEAR, message = START_YEAR_MESSAGE)
            @Max(value = MAX_START_YEAR, message = START_YEAR_MESSAGE)
            Integer startYear) {
    }

    /** Transkriptteki bir ders; not boşsa ders o dönem alınıyordur. */
    public record ImportCourse(
            @NotNull(message = "Dönem zorunludur")
            @Min(value = 1, message = "Dönem en az 1 olmalı")
            @Max(value = MAX_SEMESTER, message = "Dönem en fazla " + MAX_SEMESTER + " olabilir")
            Integer semester,

            @NotBlank(message = "Ders kodu boş olamaz")
            @Size(max = 20, message = "Ders kodu en fazla 20 karakter olabilir")
            String courseCode,

            @NotBlank(message = "Ders adı boş olamaz")
            @Size(max = 150, message = "Ders adı en fazla 150 karakter olabilir")
            String courseName,

            @NotNull(message = "AKTS zorunludur")
            @Min(value = 1, message = "AKTS en az 1 olmalı")
            @Max(value = 30, message = "AKTS en fazla 30 olabilir")
            Integer ects,

            LetterGrade grade,

            @Size(max = 20, message = "Ders kodu en fazla 20 karakter olabilir")
            String replacesCode) {
    }

    /** Kalınan/çekilinen dersi sonraki bir dönemde tekrar alma. */
    public record Retake(
            @NotNull(message = "Dönem zorunludur")
            @Min(value = 2, message = "Dönem en az 2 olmalı")
            @Max(value = MAX_SEMESTER, message = "Dönem en fazla " + MAX_SEMESTER + " olabilir")
            Integer semester) {
    }
}
