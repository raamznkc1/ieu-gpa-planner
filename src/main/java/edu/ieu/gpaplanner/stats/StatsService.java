package edu.ieu.gpaplanner.stats;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Günlük toplam sayıları yazar. Her kayıt kendi işleminde yapılır: sayaç hatası asıl işi (kayıt, içe aktarma)
 * geri almaz, yalnızca günlüğe yazılır.
 */
@Service
public class StatsService {

    /** Günler İstanbul saatine göre ayrılır. */
    public static final ZoneId ZONE = ZoneId.of("Europe/Istanbul");

    private static final Logger log = LoggerFactory.getLogger(StatsService.class);

    private final DailyStatRepository repository;
    private final Clock clock;
    private final TransactionTemplate tx;

    public StatsService(DailyStatRepository repository, Clock clock, PlatformTransactionManager transactions) {
        this.repository = repository;
        this.clock = clock;
        this.tx = new TransactionTemplate(transactions);
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public static LocalDate dayOf(Instant instant) {
        return LocalDate.ofInstant(instant, ZONE);
    }

    public LocalDate today() {
        return dayOf(clock.instant());
    }

    /** Bugünün sayısını bir artırır. {@code page} yalnızca sayfa görüntülemede dolu, diğerlerinde null olabilir. */
    public void record(StatMetric metric, String page) {
        String key = page == null ? "" : page;
        if (key.length() > DailyStat.MAX_PAGE) {
            throw new IllegalArgumentException("Sayfa adı çok uzun: " + key);
        }
        LocalDate day = today();
        // Tek sunucu: eşzamanlı ilk kayıtlar aynı satırı iki kez eklemeye çalışmasın diye sıraya girer.
        synchronized (this) {
            try {
                incrementOrInsert(day, metric, key);
            } catch (DataIntegrityViolationException race) {
                try {
                    incrementOrInsert(day, metric, key);
                } catch (RuntimeException e) {
                    log.warn("İstatistik yazılamadı: {} {}", metric, key, e);
                }
            } catch (RuntimeException e) {
                log.warn("İstatistik yazılamadı: {} {}", metric, key, e);
            }
        }
    }

    private void incrementOrInsert(LocalDate day, StatMetric metric, String page) {
        tx.executeWithoutResult(status -> {
            if (repository.increment(day, metric, page) == 0) {
                repository.saveAndFlush(new DailyStat(day, metric, page, 1));
            }
        });
    }
}
