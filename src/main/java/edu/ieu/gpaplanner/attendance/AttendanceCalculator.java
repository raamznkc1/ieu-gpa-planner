package edu.ieu.gpaplanner.attendance;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Devam hakkı hesabı (tam sayı aritmetiği, yüzde birlik saatlerle): izin verilen saat =
 * toplam saat × (1 − sınır); öğrenci hakkını elle girdiyse o kullanılır.
 */
final class AttendanceCalculator {

    private AttendanceCalculator() {
    }

    /** Bir türün hesabı; o türde haftalık saat yoksa null. */
    static AttendanceResponses.Allowance allowance(int weeklyHours, int weeks, int limit, Integer ownHours,
            int usedHours) {
        if (weeklyHours <= 0) {
            return null;
        }
        int total = weeklyHours * weeks;
        long allowed = ownHours != null ? ownHours * 100L : (long) total * (100 - limit);
        long remaining = allowed - usedHours * 100L;
        return new AttendanceResponses.Allowance(total, hours(allowed), usedHours, hours(Math.max(0, remaining)),
                status(usedHours * 100L, allowed));
    }

    static AttendanceStatus status(long used, long allowed) {
        if (used > allowed) {
            return AttendanceStatus.NA_RISKI;
        }
        if (allowed == 0 || used * 100 > allowed * 80) {
            return AttendanceStatus.SON_HAK;
        }
        return used * 100 >= allowed * 50 ? AttendanceStatus.YAKLASIYOR : AttendanceStatus.RAHAT;
    }

    private static BigDecimal hours(long hundredths) {
        return BigDecimal.valueOf(hundredths).divide(BigDecimal.valueOf(100), 2, RoundingMode.UNNECESSARY);
    }
}
