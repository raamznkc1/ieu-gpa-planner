package edu.ieu.gpaplanner.term;

import edu.ieu.gpaplanner.grade.LetterGrade;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Bir döneme ders/not eklerken gönderilen veri. {@code grade} boş bırakılabilir (ders devam ediyor).
 */
public record GradeRequest(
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

        LetterGrade grade
) {
}
