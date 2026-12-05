package edu.ieu.gpaplanner.feedback;

/** Geri bildirimin türü. */
public enum FeedbackType {
    SUGGESTION("Öneri"),
    BUG("Hata"),
    OTHER("Diğer");

    private final String label;

    FeedbackType(String label) {
        this.label = label;
    }

    /** Türkçe adı (e-postada ve yönetici sayfasında). */
    public String label() {
        return label;
    }
}
