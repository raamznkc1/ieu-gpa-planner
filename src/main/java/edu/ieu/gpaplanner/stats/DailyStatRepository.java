package edu.ieu.gpaplanner.stats;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DailyStatRepository extends JpaRepository<DailyStat, Long> {

    /** Satır varsa sayıyı bir artırır; güncellenen satır sayısını döner (0: satır yok). */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update DailyStat s set s.count = s.count + 1 where s.day = :day and s.metric = :metric and s.page = :page")
    int increment(@Param("day") LocalDate day, @Param("metric") StatMetric metric, @Param("page") String page);

    Optional<DailyStat> findByDayAndMetricAndPage(LocalDate day, StatMetric metric, String page);

    List<DailyStat> findAllByDayGreaterThanEqualOrderByDayAsc(LocalDate from);
}
