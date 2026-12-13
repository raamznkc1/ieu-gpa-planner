package edu.ieu.gpaplanner.attendance;

import java.time.DayOfWeek;
import java.time.LocalTime;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Ders programındaki bir satır: gün, başlangıç saati, süre (ders saati) ve tür. */
@Embeddable
public record ClassSession(
        @NotNull(message = "Gün zorunludur")
        @Enumerated(EnumType.STRING)
        @Column(name = "week_day", nullable = false, length = 10)
        DayOfWeek day,

        @NotNull(message = "Başlangıç saati zorunludur")
        @Column(name = "start_time", nullable = false)
        LocalTime start,

        @Min(value = 1, message = "Ders süresi en az 1 saat olmalı")
        @Max(value = 10, message = "Ders süresi en fazla 10 saat olabilir")
        @Column(name = "hours", nullable = false)
        int hours,

        @NotNull(message = "Tür zorunludur")
        @Enumerated(EnumType.STRING)
        @Column(name = "kind", nullable = false, length = 10)
        AbsenceKind kind
) {
}
