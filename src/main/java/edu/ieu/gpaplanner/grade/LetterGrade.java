package edu.ieu.gpaplanner.grade;

import java.math.BigDecimal;

/**
 * İzmir Ekonomi Üniversitesi harf notları.
 *
 * <p>AA … FF ve NA (devamsızlıktan kalma, 0 sayılır) ortalamaya girer.
 * W (dersten çekilme), S (yeterli), U (yetersiz), EX (muaf) ve I (eksik)
 * ortalamaya girmez.
 */
public enum LetterGrade {
    AA("4.00", true),
    BA("3.50", true),
    BB("3.00", true),
    CB("2.50", true),
    CC("2.00", true),
    DC("1.50", true),
    DD("1.00", true),
    FD("0.50", true),
    FF("0.00", true),
    NA("0.00", true),
    W(null, false),
    S(null, false),
    U(null, false),
    EX(null, false),
    I(null, false);

    private final BigDecimal points;
    private final boolean countsInGpa;

    LetterGrade(String points, boolean countsInGpa) {
        this.points = points == null ? null : new BigDecimal(points);
        this.countsInGpa = countsInGpa;
    }

    /** Katsayı (ör. BA → 3.50). Ortalamaya girmeyen notlar için {@code null}. */
    public BigDecimal points() {
        return points;
    }

    public boolean countsInGpa() {
        return countsInGpa;
    }

    /** Dersi geçirip AKTS'sini kazandıran notlar: AA–DD, S (yeterli) ve EX (muaf). */
    /** Notsuz (S/U) derslerde harf notunun karşılığı: geçer not S, kalır not U. */
    public LetterGrade asPassFail() {
        return isPassing() ? S : U;
    }

    public boolean isPassing() {
        return switch (this) {
            case AA, BA, BB, CB, CC, DC, DD, S, EX -> true;
            case FD, FF, NA, W, U, I -> false;
        };
    }
}
