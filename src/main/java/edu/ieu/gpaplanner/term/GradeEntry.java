package edu.ieu.gpaplanner.term;

import edu.ieu.gpaplanner.gpa.GpaCalculator;
import edu.ieu.gpaplanner.grade.LetterGrade;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Bir dersin bir dönemde alınışı ve notu.
 */
@Entity
@Table(name = "grade_entries")
public class GradeEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "term_id", nullable = false)
    private Term term;

    /** Ders kodu, ör. "SE 115". Tekrar alınan dersler bu kodla eşleştirilir. */
    @Column(nullable = false, length = 20)
    private String courseCode;

    @Column(nullable = false, length = 150)
    private String courseName;

    @Column(nullable = false)
    private int ects;

    /** Harf notu; ders devam ediyorsa {@code null}. */
    @Enumerated(EnumType.STRING)
    @Column(length = 2)
    private LetterGrade grade;

    protected GradeEntry() {
        // JPA için gerekli boş yapıcı
    }

    public GradeEntry(String courseCode, String courseName, int ects, LetterGrade grade) {
        this.courseCode = courseCode;
        this.courseName = courseName;
        this.ects = ects;
        this.grade = grade;
    }

    public GpaCalculator.Attempt toAttempt() {
        return new GpaCalculator.Attempt(courseCode, ects, grade, term.order());
    }

    public Long getId() {
        return id;
    }

    public Term getTerm() {
        return term;
    }

    void setTerm(Term term) {
        this.term = term;
    }

    public String getCourseCode() {
        return courseCode;
    }

    public void setCourseCode(String courseCode) {
        this.courseCode = courseCode;
    }

    public String getCourseName() {
        return courseName;
    }

    public void setCourseName(String courseName) {
        this.courseName = courseName;
    }

    public int getEcts() {
        return ects;
    }

    public void setEcts(int ects) {
        this.ects = ects;
    }

    public LetterGrade getGrade() {
        return grade;
    }

    public void setGrade(LetterGrade grade) {
        this.grade = grade;
    }
}
