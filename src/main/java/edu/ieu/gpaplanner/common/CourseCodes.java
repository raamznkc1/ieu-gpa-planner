package edu.ieu.gpaplanner.common;

import java.util.Locale;

/** Ders kodu yardımcıları. */
public final class CourseCodes {

    private CourseCodes() {
    }

    /** " se  115 " → "SE 115": boşlukları düzeltir, büyük harfe çevirir. */
    public static String normalize(String code) {
        return code.trim().replaceAll("\\s+", " ").toUpperCase(Locale.ROOT);
    }

    /** Normalleştirir; ayrıca bitişik yazılmış kodu ayırır ("se115" → "SE 115"). */
    public static String normalizeSpaced(String code) {
        return normalize(code).replaceFirst("^(\\p{L}+)(\\d)", "$1 $2");
    }
}
