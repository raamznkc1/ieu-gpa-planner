package edu.ieu.gpaplanner.stats;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import edu.ieu.gpaplanner.support.MutableClock;
import edu.ieu.gpaplanner.support.TestAuth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
class StatsServiceTest {

    @Autowired
    private StatsService stats;

    @Autowired
    private DailyStatRepository repository;

    @Autowired
    private MutableClock clock;

    @Autowired
    private WebApplicationContext context;

    @BeforeEach
    void setUp() {
        TestAuth.cleanDatabase(context);
    }

    private long count(LocalDate day, StatMetric metric, String page) {
        return repository.findByDayAndMetricAndPage(day, metric, page).map(DailyStat::getCount).orElse(0L);
    }

    @Test
    void recordsDailyTotalsPerMetricAndPage() {
        LocalDate today = stats.today();
        stats.record(StatMetric.PAGE_VIEW, "overview");
        stats.record(StatMetric.PAGE_VIEW, "overview");
        stats.record(StatMetric.PAGE_VIEW, "courses");
        stats.record(StatMetric.SIGNUP, null);

        assertThat(count(today, StatMetric.PAGE_VIEW, "overview")).isEqualTo(2);
        assertThat(count(today, StatMetric.PAGE_VIEW, "courses")).isEqualTo(1);
        assertThat(count(today, StatMetric.SIGNUP, "")).isEqualTo(1);
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void nextDayGetsItsOwnRow() {
        LocalDate today = stats.today();
        stats.record(StatMetric.UNIQUE_VISITOR, null);
        clock.advance(Duration.ofDays(1));
        stats.record(StatMetric.UNIQUE_VISITOR, null);

        assertThat(count(today, StatMetric.UNIQUE_VISITOR, "")).isEqualTo(1);
        assertThat(count(today.plusDays(1), StatMetric.UNIQUE_VISITOR, "")).isEqualTo(1);
    }

    @Test
    void concurrentFirstRecordsDoNotLoseCounts() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(8);
        for (int i = 0; i < 40; i++) {
            pool.submit(() -> stats.record(StatMetric.TARGET_SET, null));
        }
        pool.shutdown();
        assertThat(pool.awaitTermination(30, TimeUnit.SECONDS)).isTrue();
        assertThat(count(stats.today(), StatMetric.TARGET_SET, "")).isEqualTo(40);
    }

    @Test
    void daysAreSplitByIstanbulTime() {
        // 21:30 UTC = 00:30 İstanbul (UTC+3): ertesi gün
        assertThat(StatsService.dayOf(Instant.parse("2026-12-07T21:30:00Z"))).isEqualTo(LocalDate.of(2026, 12, 8));
        assertThat(StatsService.dayOf(Instant.parse("2026-12-07T20:59:59Z"))).isEqualTo(LocalDate.of(2026, 12, 7));
    }

    @Test
    void tooLongPageNamesAreRejected() {
        assertThatThrownBy(() -> stats.record(StatMetric.PAGE_VIEW, "x".repeat(DailyStat.MAX_PAGE + 1)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rowsHoldOnlyDayMetricPageAndCount() {
        String[] fields = Arrays.stream(DailyStat.class.getDeclaredFields())
                .filter(f -> !Modifier.isStatic(f.getModifiers()))
                .map(Field::getName)
                .toArray(String[]::new);
        assertThat(fields).containsExactlyInAnyOrder("id", "day", "metric", "page", "count");
    }
}
