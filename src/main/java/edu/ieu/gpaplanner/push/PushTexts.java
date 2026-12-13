package edu.ieu.gpaplanner.push;

import java.time.LocalTime;

/** Bildirim metinlerinin Türkçe ek kuralı. */
final class PushTexts {

    private static final String[] ONES = {"da", "de", "de", "te", "te", "te", "da", "de", "de", "da"};
    private static final String[] TENS = {"", "da", "de", "da", "ta", "de"};

    private PushTexts() {
    }

    /** "14:00'te", "09:40'ta": ek, saatin okunuşundaki son sayıya göre. */
    static String at(LocalTime time) {
        int last = time.getMinute() != 0 ? time.getMinute() : time.getHour();
        String suffix = last % 10 == 0 && last > 0 ? TENS[last / 10] : ONES[last % 10];
        return "%02d:%02d'%s".formatted(time.getHour(), time.getMinute(), suffix);
    }
}
