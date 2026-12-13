package edu.ieu.gpaplanner.exam;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * RFC 5545 takvim metni (.ics). Saatler Europe/Istanbul'dadır (yıl boyu +03:00, yaz saati yok).
 */
final class ICalendar {

    static final ZoneId ZONE = ZoneId.of("Europe/Istanbul");

    /** Bir satır en fazla bu kadar bayt (satır sonu hariç); uzunu katlanır. */
    private static final int MAX_OCTETS = 75;

    private static final DateTimeFormatter DATE = DateTimeFormatter.BASIC_ISO_DATE;
    private static final DateTimeFormatter LOCAL = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");
    private static final DateTimeFormatter UTC = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'")
            .withZone(ZoneOffset.UTC);

    /**
     * @param time       yoksa etkinlik tüm gündür
     * @param weeklyUntil doluysa etkinlik bu güne kadar (dahil) her hafta yinelenir
     * @param alarms     başlangıca göre uyarı süreleri (ör. "-P1D", "-PT1H")
     */
    record Event(String uid, String summary, String location, String description, LocalDate date, LocalTime time,
            int minutes, LocalDate weeklyUntil, List<String> alarms) {
    }

    private ICalendar() {
    }

    static String write(String name, List<Event> events, Instant stamp) {
        StringBuilder out = new StringBuilder();
        line(out, "BEGIN:VCALENDAR");
        line(out, "VERSION:2.0");
        line(out, "PRODID:-//ieugpa.app//Exam Calendar//TR");
        line(out, "CALSCALE:GREGORIAN");
        line(out, "METHOD:PUBLISH");
        line(out, "X-WR-CALNAME:" + escape(name));
        line(out, "X-WR-TIMEZONE:" + ZONE.getId());
        // Abone takvimlerin ne sıklıkla yenileyeceğine dair öneri
        line(out, "REFRESH-INTERVAL;VALUE=DURATION:PT6H");
        line(out, "X-PUBLISHED-TTL:PT6H");
        line(out, "BEGIN:VTIMEZONE");
        line(out, "TZID:" + ZONE.getId());
        line(out, "BEGIN:STANDARD");
        line(out, "DTSTART:19700101T000000");
        line(out, "TZOFFSETFROM:+0300");
        line(out, "TZOFFSETTO:+0300");
        line(out, "TZNAME:+03");
        line(out, "END:STANDARD");
        line(out, "END:VTIMEZONE");
        events.forEach(e -> event(out, e, stamp));
        line(out, "END:VCALENDAR");
        return out.toString();
    }

    private static void event(StringBuilder out, Event e, Instant stamp) {
        line(out, "BEGIN:VEVENT");
        line(out, "UID:" + e.uid());
        line(out, "DTSTAMP:" + UTC.format(stamp));
        if (e.time() == null) {
            line(out, "DTSTART;VALUE=DATE:" + DATE.format(e.date()));
            line(out, "DTEND;VALUE=DATE:" + DATE.format(e.date().plusDays(1)));
        } else {
            LocalDateTime start = e.date().atTime(e.time());
            line(out, "DTSTART;TZID=" + ZONE.getId() + ":" + LOCAL.format(start));
            line(out, "DTEND;TZID=" + ZONE.getId() + ":" + LOCAL.format(start.plusMinutes(e.minutes())));
        }
        if (e.weeklyUntil() != null) {
            // DTSTART saat dilimliyken UNTIL UTC olmak zorunda
            Instant until = e.weeklyUntil().atTime(23, 59, 59).atZone(ZONE).toInstant();
            line(out, "RRULE:FREQ=WEEKLY;UNTIL=" + UTC.format(until));
        }
        line(out, "SUMMARY:" + escape(e.summary()));
        if (e.location() != null) {
            line(out, "LOCATION:" + escape(e.location()));
        }
        if (e.description() != null) {
            line(out, "DESCRIPTION:" + escape(e.description()));
        }
        for (String trigger : e.alarms()) {
            line(out, "BEGIN:VALARM");
            line(out, "ACTION:DISPLAY");
            line(out, "DESCRIPTION:" + escape(e.summary()));
            line(out, "TRIGGER:" + trigger);
            line(out, "END:VALARM");
        }
        line(out, "END:VEVENT");
    }

    /** TEXT değerlerinde ters bölü, noktalı virgül, virgül ve satır sonu kaçırılır; diğer denetim karakterleri atılır. */
    static String escape(String text) {
        return text.replace("\\", "\\\\")
                .replace(";", "\\;")
                .replace(",", "\\,")
                .replaceAll("\r\n|\r|\n", "\\\\n")
                .replaceAll("[\\p{Cntrl}&&[^\t]]", "");
    }

    /** Satırı CRLF ile ekler; 75 bayttan uzunsa karakteri bölmeden katlar (devam satırı boşlukla başlar). */
    static void line(StringBuilder out, String content) {
        int octets = 0;
        for (int i = 0; i < content.length(); ) {
            int c = content.codePointAt(i);
            int size = new String(Character.toChars(c)).getBytes(StandardCharsets.UTF_8).length;
            if (octets + size > MAX_OCTETS) {
                out.append("\r\n ");
                octets = 1;
            }
            out.appendCodePoint(c);
            octets += size;
            i += Character.charCount(c);
        }
        out.append("\r\n");
    }
}
