package edu.ieu.gpaplanner.gpa;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import edu.ieu.gpaplanner.grade.LetterGrade;

/**
 * GNO / dönem ortalaması hesabı. Veritabanından bağımsızdır, sadece sayılarla çalışır.
 *
 * <p>Kurallar:
 * <ul>
 *   <li>Ortalama = Σ(katsayı × AKTS) / Σ(AKTS), iki ondalığa yuvarlanır.</li>
 *   <li>W, S, U, EX, I ve henüz girilmemiş notlar ortalamaya girmez; NA 0 sayılır.</li>
 *   <li>GNO'da bir ders birden fazla alındıysa yalnızca <b>en son</b> alınışı sayılır
 *       (son not daha düşük olsa bile).</li>
 * </ul>
 */
public final class GpaCalculator {

    private GpaCalculator() {
    }

    /**
     * Bir dersin bir dönemde alınışı.
     *
     * @param courseCode ders kodu (tekrarları bulmak için)
     * @param ects       AKTS
     * @param grade      harf notu, henüz yoksa {@code null}
     * @param termOrder  dönemin sırası; büyük olan daha yenidir
     */
    public record Attempt(String courseCode, int ects, LetterGrade grade, int termOrder) {
    }

    /**
     * @param gpa         ortalama; ortalamaya giren hiç ders yoksa {@code null}
     * @param countedEcts ortalamaya giren toplam AKTS
     */
    public record Result(BigDecimal gpa, int countedEcts) {
    }

    /** Dönem ortalaması: verilen derslerin hepsi (tekrar ayıklaması yapılmadan) hesaba katılır. */
    public static Result termGpa(Collection<Attempt> attempts) {
        return average(attempts);
    }

    /** Genel not ortalaması: her dersin yalnızca en son alınışı sayılır. */
    public static Result cumulativeGpa(Collection<Attempt> attempts) {
        return average(latestAttempts(attempts));
    }

    /** Tamamlanan AKTS: en son alınışı geçer notlu (AA–DD, S, EX) derslerin AKTS toplamı. */
    public static int completedEcts(Collection<Attempt> attempts) {
        return latestAttempts(attempts).stream()
                .filter(a -> a.grade() != null && a.grade().isPassing())
                .mapToInt(Attempt::ects)
                .sum();
    }

    private static Collection<Attempt> latestAttempts(Collection<Attempt> attempts) {
        Map<String, Attempt> latest = new LinkedHashMap<>();
        attempts.stream()
                .sorted(Comparator.comparingInt(Attempt::termOrder))
                .forEach(a -> latest.put(a.courseCode(), a));
        return latest.values();
    }

    private static Result average(Collection<Attempt> attempts) {
        List<Attempt> counted = attempts.stream()
                .filter(a -> a.grade() != null && a.grade().countsInGpa())
                .toList();
        int totalEcts = counted.stream().mapToInt(Attempt::ects).sum();
        if (totalEcts == 0) {
            return new Result(null, 0);
        }
        BigDecimal weighted = counted.stream()
                .map(a -> a.grade().points().multiply(BigDecimal.valueOf(a.ects())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal gpa = weighted.divide(BigDecimal.valueOf(totalEcts), 2, RoundingMode.HALF_UP);
        return new Result(gpa, totalEcts);
    }
}
