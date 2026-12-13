package edu.ieu.gpaplanner.attendance;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Yanıtlar. */
public final class AttendanceResponses {

    private AttendanceResponses() {
    }

    public record Settings(int theoryHours, int practiceHours, int weeks, int theoryLimit, int practiceLimit,
            List<ClassSession> schedule) {

        static Settings from(AttendanceSetting s) {
            return new Settings(s.getTheoryHours(), s.getPracticeHours(), s.getWeeks(), s.getTheoryLimit(),
                    s.getPracticeLimit(), List.copyOf(s.getSchedule()));
        }
    }

    /** Bir türün (teorik ya da uygulama) hesabı. {@code allowedHours} kesirli olabilir (ör. 12,6). */
    public record Allowance(int totalHours, BigDecimal allowedHours, int usedHours, BigDecimal remainingHours,
            int sessionHours, int remainingSessions, AttendanceStatus status) {
    }

    public record Entry(Long id, LocalDate date, int hours, AbsenceKind kind) {

        static Entry from(Absence a) {
            return new Entry(a.getId(), a.getDate(), a.getHours(), a.getKind());
        }
    }

    /** Ayar girilmemişse {@code settings} ve hesaplar null. {@code status} iki türün kötü olanı. */
    public record Course(Long courseId, String courseCode, String courseName, int ects, Settings settings,
            Allowance theory, Allowance practice, AttendanceStatus status, List<Entry> absences) {
    }

    public record Overview(List<Course> courses) {
    }
}
