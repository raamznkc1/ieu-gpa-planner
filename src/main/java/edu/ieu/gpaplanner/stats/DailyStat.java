package edu.ieu.gpaplanner.stats;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * Bir günün bir metrikteki toplam sayısı. Yalnızca gün, metrik, sayfa adı ve sayı tutulur:
 * kişi, IP, tarayıcı ya da kullanıcı kimliği hiçbir sütunda yok.
 */
@Entity
@Table(name = "daily_stat", uniqueConstraints = @UniqueConstraint(
        name = "uk_daily_stat_day_metric_page", columnNames = {"stat_day", "metric", "page"}))
public class DailyStat {

    public static final int MAX_PAGE = 40;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Europe/Istanbul saatine göre gün. */
    @Column(name = "stat_day", nullable = false)
    private LocalDate day;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatMetric metric;

    /** Sayfa görüntülemede sayfa adı; diğer metriklerde boş. */
    @Column(nullable = false, length = MAX_PAGE)
    private String page;

    @Column(name = "total", nullable = false)
    private long count;

    protected DailyStat() {
    }

    DailyStat(LocalDate day, StatMetric metric, String page, long count) {
        this.day = day;
        this.metric = metric;
        this.page = page;
        this.count = count;
    }

    public LocalDate getDay() {
        return day;
    }

    public StatMetric getMetric() {
        return metric;
    }

    public String getPage() {
        return page;
    }

    public long getCount() {
        return count;
    }
}
