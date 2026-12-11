package edu.ieu.gpaplanner.gpa;

import java.util.List;

import edu.ieu.gpaplanner.grade.LetterGrade;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * "Ya şu notları alırsam?" sorusu: varsayımsal dersler ve notlar. Ya düz {@code courses} listesi ya da dönem
 * dönem {@code terms} verilir (ikisi de boşsa 400). Hiçbir şey kaydedilmez.
 */
public record SimulationRequest(
        List<@Valid @NotNull SimulatedCourse> courses,

        /** Çok dönemli simülasyon: verilirse {@code courses} yerine kullanılır. */
        @Size(max = 30, message = "En fazla 30 dönem girilebilir")
        List<@Valid @NotNull SimulatedTerm> terms
) {

    public SimulationRequest(List<SimulatedCourse> courses) {
        this(courses, null);
    }

    public record SimulatedCourse(
            @NotBlank(message = "Ders kodu boş olamaz")
            @Size(max = 20, message = "Ders kodu en fazla 20 karakter olabilir")
            String courseCode,

            @NotNull(message = "AKTS zorunludur")
            @Min(value = 1, message = "AKTS en az 1 olmalı")
            @Max(value = 30, message = "AKTS en fazla 30 olabilir")
            Integer ects,

            @NotNull(message = "Not zorunludur")
            LetterGrade grade
    ) {
    }

    /** Bir dönemin varsayımsal dersleri; notu boş (null) dersler hesaba girmez. */
    public record SimulatedTerm(
            @NotNull(message = "Dönem zorunludur")
            @Min(value = 1, message = "Dönem en az 1 olmalı")
            @Max(value = 30, message = "Dönem en fazla 30 olabilir")
            Integer semester,

            @NotNull(message = "Dönem dersleri zorunludur")
            @Size(max = 40, message = "Bir dönemde en fazla 40 ders olabilir")
            List<@Valid @NotNull TermCourse> courses
    ) {
    }

    public record TermCourse(
            @NotBlank(message = "Ders kodu boş olamaz")
            @Size(max = 20, message = "Ders kodu en fazla 20 karakter olabilir")
            String courseCode,

            @NotNull(message = "AKTS zorunludur")
            @Min(value = 1, message = "AKTS en az 1 olmalı")
            @Max(value = 30, message = "AKTS en fazla 30 olabilir")
            Integer ects,

            LetterGrade grade
    ) {
    }
}
