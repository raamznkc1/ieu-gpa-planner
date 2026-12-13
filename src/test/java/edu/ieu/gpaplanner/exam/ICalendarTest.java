package edu.ieu.gpaplanner.exam;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.Test;

class ICalendarTest {

    private static final Instant STAMP = Instant.parse("2026-12-14T09:05:00Z");

    private static String write(ICalendar.Event... events) {
        return ICalendar.write("Sınavlar", List.of(events), STAMP);
    }

    @Test
    void timedEventHasZoneStampUidAndAlarms() {
        String ics = write(new ICalendar.Event("exam-1@ieugpa.app", "SE 302 Final", "M 201", null,
                LocalDate.of(2027, 1, 8), LocalTime.of(10, 0), 120, null, List.of("-P1D", "-PT1H")));
        assertThat(ics)
                .startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")
                .endsWith("END:VCALENDAR\r\n")
                .contains("BEGIN:VTIMEZONE\r\nTZID:Europe/Istanbul\r\n")
                .contains("UID:exam-1@ieugpa.app\r\nDTSTAMP:20261214T090500Z\r\n")
                .contains("DTSTART;TZID=Europe/Istanbul:20270108T100000\r\n")
                .contains("DTEND;TZID=Europe/Istanbul:20270108T120000\r\n")
                .contains("TRIGGER:-P1D\r\n")
                .contains("TRIGGER:-PT1H\r\n")
                .doesNotContain("RRULE");
        assertThat(ics.replace("\r\n", "")).doesNotContain("\n", "\r");
    }

    @Test
    void allDayAndWeeklyEvents() {
        String ics = write(
                new ICalendar.Event("a", "Proje", null, null, LocalDate.of(2026, 12, 31), null, 0, null, List.of()),
                new ICalendar.Event("b", "Ders", null, null, LocalDate.of(2026, 9, 21), LocalTime.of(9, 30), 100,
                        LocalDate.of(2027, 1, 8), List.of()));
        assertThat(ics)
                .contains("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\n")
                // 8 Ocak 23:59:59 İstanbul = 20:59:59 UTC
                .contains("RRULE:FREQ=WEEKLY;UNTIL=20270108T205959Z\r\n");
    }

    @Test
    void textIsEscaped() {
        assertThat(ICalendar.escape("a\\b; c, d\r\ne\nf")).isEqualTo("a\\\\b\\; c\\, d\\ne\\nf");
    }

    @Test
    void longLinesAreFoldedByOctetsWithoutSplittingCharacters() {
        String note = "ğüşıöç 📅 ".repeat(30);
        StringBuilder out = new StringBuilder();
        ICalendar.line(out, "DESCRIPTION:" + note);
        String[] lines = out.toString().split("\r\n");
        assertThat(lines).hasSizeGreaterThan(5)
                .allSatisfy(l -> assertThat(l.getBytes(StandardCharsets.UTF_8).length).isLessThanOrEqualTo(75));
        assertThat(out.toString().replace("\r\n ", "")).isEqualTo("DESCRIPTION:" + note + "\r\n");
    }
}
