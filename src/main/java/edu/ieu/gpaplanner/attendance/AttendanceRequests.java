package edu.ieu.gpaplanner.attendance;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** İstek gövdeleri. */
public final class AttendanceRequests {

    private AttendanceRequests() {
    }

    /** Hafta sayısı ve sınırlar boşsa varsayılanlar kullanılır. */
    public record Settings(
            @NotNull(message = "Haftalık teorik saat zorunludur")
            @Min(value = 0, message = "Saat negatif olamaz")
            @Max(value = 20, message = "Haftalık saat en fazla 20 olabilir")
            Integer theoryHours,

            @NotNull(message = "Haftalık uygulama saati zorunludur")
            @Min(value = 0, message = "Saat negatif olamaz")
            @Max(value = 20, message = "Haftalık saat en fazla 20 olabilir")
            Integer practiceHours,

            @Min(value = 1, message = "Hafta sayısı en az 1 olmalı")
            @Max(value = 30, message = "Hafta sayısı en fazla 30 olabilir")
            Integer weeks,

            @Min(value = 0, message = "Devam sınırı 0 ile 100 arasında olmalı")
            @Max(value = 100, message = "Devam sınırı 0 ile 100 arasında olmalı")
            Integer theoryLimit,

            @Min(value = 0, message = "Devam sınırı 0 ile 100 arasında olmalı")
            @Max(value = 100, message = "Devam sınırı 0 ile 100 arasında olmalı")
            Integer practiceLimit,

            @Min(value = 0, message = "Devamsızlık hakkı negatif olamaz")
            @Max(value = 600, message = "Devamsızlık hakkı en fazla 600 saat olabilir")
            Integer theoryAllowance,

            @Min(value = 0, message = "Devamsızlık hakkı negatif olamaz")
            @Max(value = 600, message = "Devamsızlık hakkı en fazla 600 saat olabilir")
            Integer practiceAllowance,

            @Size(max = 10, message = "En fazla 10 program satırı girilebilir")
            List<@Valid @NotNull ClassSession> schedule
    ) {
    }

    public record NewAbsence(
            @NotNull(message = "Tarih zorunludur")
            LocalDate date,

            @NotNull(message = "Saat zorunludur")
            @Min(value = 1, message = "Saat en az 1 olmalı")
            @Max(value = 12, message = "Saat en fazla 12 olabilir")
            Integer hours,

            @NotNull(message = "Tür zorunludur")
            AbsenceKind kind
    ) {
    }
}
