package edu.ieu.gpaplanner.term;

/** Akademik dönem. Sıralama: Güz → Bahar → Yaz. */
public enum Season {
    FALL("Güz"),
    SPRING("Bahar"),
    SUMMER("Yaz");

    private final String label;

    Season(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
