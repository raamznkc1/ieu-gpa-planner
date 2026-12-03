package edu.ieu.gpaplanner.gpa;

import java.util.List;

import edu.ieu.gpaplanner.grade.LetterGrade;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * "Ya şu notları alırsam?" sorusu: varsayımsal dersler ve notlar.
 * Hiçbir şey kaydedilmez.
 */
public record SimulationRequest(
        @NotEmpty(message = "En az bir ders girilmeli")
        List<@Valid @NotNull SimulatedCourse> courses
) {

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
}
