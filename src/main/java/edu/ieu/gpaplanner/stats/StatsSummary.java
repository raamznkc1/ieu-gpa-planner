package edu.ieu.gpaplanner.stats;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Yönetici sayfası için son {@code n} günün özeti: her günün sayıları (boş günler 0), dönem toplamları ve
 * sayfa adına göre görüntüleme toplamları. {@code totals.visitors} günlük tekil ziyaretçilerin toplamıdır;
 * günler arasında kişi eşleştirilmediği için aynı kişi farklı günlerde ayrı sayılır.
 */
public record StatsSummary(LocalDate from, LocalDate to, List<Day> days, Counts totals, List<PageViews> pages) {

    /** Bir günün (ya da dönemin) sayıları. */
    public record Counts(long visitors, long pageViews, long signups, long transcriptImports, long targetsSet,
            long guestStarts, long passkeyLogins, long attendanceLogs, long gradeCalcs, long examAdds,
            long pushSubscribes, long pushSends, long quickCommands, long accountDeletes, long dataExports) {

        static Counts of(Map<StatMetric, Long> values) {
            return new Counts(
                    values.getOrDefault(StatMetric.UNIQUE_VISITOR, 0L),
                    values.getOrDefault(StatMetric.PAGE_VIEW, 0L),
                    values.getOrDefault(StatMetric.SIGNUP, 0L),
                    values.getOrDefault(StatMetric.TRANSCRIPT_IMPORT, 0L),
                    values.getOrDefault(StatMetric.TARGET_SET, 0L),
                    values.getOrDefault(StatMetric.GUEST_START, 0L),
                    values.getOrDefault(StatMetric.PASSKEY_LOGIN, 0L),
                    values.getOrDefault(StatMetric.ATTENDANCE_LOG, 0L),
                    values.getOrDefault(StatMetric.GRADE_CALC, 0L),
                    values.getOrDefault(StatMetric.EXAM_ADD, 0L),
                    values.getOrDefault(StatMetric.PUSH_SUBSCRIBE, 0L),
                    values.getOrDefault(StatMetric.PUSH_SENT, 0L),
                    values.getOrDefault(StatMetric.QUICK_COMMAND, 0L),
                    values.getOrDefault(StatMetric.ACCOUNT_DELETE, 0L),
                    values.getOrDefault(StatMetric.DATA_EXPORT, 0L));
        }
    }

    public record Day(LocalDate day, long visitors, long pageViews, long signups, long transcriptImports,
            long targetsSet, long guestStarts, long passkeyLogins,
            long attendanceLogs, long gradeCalcs, long examAdds,
            long pushSubscribes, long pushSends, long quickCommands, long accountDeletes, long dataExports) {
    }

    public record PageViews(String page, long views) {
    }

    /** {@code rows}: {@code from} ile {@code to} arasındaki (ikisi dahil) satırlar. */
    static StatsSummary of(LocalDate from, LocalDate to, List<DailyStat> rows) {
        Map<LocalDate, Map<StatMetric, Long>> byDay = new LinkedHashMap<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            byDay.put(d, new EnumMap<>(StatMetric.class));
        }
        Map<StatMetric, Long> totals = new EnumMap<>(StatMetric.class);
        Map<String, Long> pages = new HashMap<>();
        for (DailyStat row : rows) {
            Map<StatMetric, Long> day = byDay.get(row.getDay());
            if (day == null) {
                continue;
            }
            day.merge(row.getMetric(), row.getCount(), Long::sum);
            totals.merge(row.getMetric(), row.getCount(), Long::sum);
            if (row.getMetric() == StatMetric.PAGE_VIEW) {
                pages.merge(row.getPage(), row.getCount(), Long::sum);
            }
        }
        List<Day> days = new ArrayList<>();
        byDay.forEach((date, values) -> {
            Counts c = Counts.of(values);
            days.add(new Day(date, c.visitors(), c.pageViews(), c.signups(), c.transcriptImports(), c.targetsSet(),
                    c.guestStarts(), c.passkeyLogins(), c.attendanceLogs(), c.gradeCalcs(),
                    c.examAdds(), c.pushSubscribes(), c.pushSends(), c.quickCommands(),
                    c.accountDeletes(), c.dataExports()));
        });
        List<PageViews> pageList = pages.entrySet().stream()
                .map(e -> new PageViews(e.getKey(), e.getValue()))
                .sorted(Comparator.comparingLong(PageViews::views).reversed().thenComparing(PageViews::page))
                .toList();
        return new StatsSummary(from, to, days, Counts.of(totals), pageList);
    }
}
