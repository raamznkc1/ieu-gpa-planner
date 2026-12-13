package edu.ieu.gpaplanner.push;

/**
 * Hizmet çalışanına (sw.js) giden mesaj.
 *
 * @param url   tıklayınca açılacak sayfa
 * @param tag   aynı etiketli bildirim öncekinin yerini alır
 * @param absence ders hatırlatmasında "Gitmedim" eylemi; diğerlerinde null
 */
public record PushMessage(String title, String body, String url, String tag, Absence absence) {

    /** @param token eylemi bir kez yapmaya yarayan gizli anahtar; {@code label} düğme metni */
    public record Absence(String token, String label, String done) {
    }
}
