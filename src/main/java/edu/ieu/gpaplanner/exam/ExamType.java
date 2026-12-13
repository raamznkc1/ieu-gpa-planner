package edu.ieu.gpaplanner.exam;

/** Sınav (ya da teslim) türü. Arayüz, not hesaplayıcıdaki aynı türdeki bileşenle eşleştirir. */
public enum ExamType {
    MIDTERM("Vize", "Midterm"),
    MIDTERM2("Vize 2", "Midterm 2"),
    QUIZ("Quiz", "Quiz"),
    FINAL("Final", "Final"),
    PROJECT("Proje teslimi", "Project due"),
    OTHER("Sınav", "Exam");

    private final String tr;
    private final String en;

    ExamType(String tr, String en) {
        this.tr = tr;
        this.en = en;
    }

    /** Takvim etkinliğinin başlığında görünen ad. */
    public String label(boolean english) {
        return english ? en : tr;
    }
}
