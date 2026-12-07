package edu.ieu.gpaplanner.stats;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;

import edu.ieu.gpaplanner.support.MutableClock;
import org.junit.jupiter.api.Test;

class VisitorDeduperTest {

    private final MutableClock clock = new MutableClock();
    private final VisitorDeduper deduper = new VisitorDeduper(clock);

    /** Saati İstanbul'da bugünün verilen saatine getirir. */
    private void setIstanbulTime(LocalTime time) {
        clock.reset();
        ZonedDateTime target = ZonedDateTime.of(LocalDate.now(StatsService.ZONE), time, StatsService.ZONE);
        clock.advance(Duration.between(clock.instant(), target.toInstant()));
    }

    @Test
    void sameKeyIsCountedOncePerDay() {
        assertThat(deduper.firstToday("10.0.0.1", "Firefox", "overview")).isTrue();
        assertThat(deduper.firstToday("10.0.0.1", "Firefox", "overview")).isFalse();
        assertThat(deduper.firstToday("10.0.0.1", "Firefox", "courses")).isTrue();
        assertThat(deduper.firstToday("10.0.0.1", "Chrome", "overview")).isTrue();
        assertThat(deduper.firstToday("10.0.0.2", "Firefox", "overview")).isTrue();
    }

    @Test
    void partBoundariesMatter() {
        assertThat(deduper.firstToday("ab", "c")).isTrue();
        assertThat(deduper.firstToday("a", "bc")).isTrue();
    }

    @Test
    void newDayInIstanbulForgetsEverything() {
        setIstanbulTime(LocalTime.of(23, 59));
        assertThat(deduper.firstToday("10.0.0.1", "Firefox")).isTrue();
        assertThat(deduper.firstToday("10.0.0.1", "Firefox")).isFalse();

        // İstanbul'da gece yarısı geçti (UTC'de hâlâ aynı gün olsa da)
        clock.advance(Duration.ofMinutes(2));
        assertThat(deduper.firstToday("10.0.0.1", "Firefox")).isTrue();
    }

    @Test
    void hourlyCapLimitsOneVisitor() {
        setIstanbulTime(LocalTime.NOON);
        for (int i = 0; i < VisitorDeduper.HOURLY_CAP; i++) {
            assertThat(deduper.withinHourlyCap("10.0.0.1", "Firefox")).isTrue();
        }
        assertThat(deduper.withinHourlyCap("10.0.0.1", "Firefox")).isFalse();
        assertThat(deduper.withinHourlyCap("10.0.0.2", "Firefox")).isTrue();

        clock.advance(Duration.ofMinutes(61));
        assertThat(deduper.withinHourlyCap("10.0.0.1", "Firefox")).isTrue();
    }

    @Test
    void clearForgetsEverything() {
        deduper.firstToday("x");
        deduper.withinHourlyCap("x");
        assertThat(deduper.size()).isEqualTo(2);
        deduper.clear();
        assertThat(deduper.size()).isZero();
        assertThat(deduper.firstToday("x")).isTrue();
    }
}
