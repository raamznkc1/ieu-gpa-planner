package edu.ieu.gpaplanner.exam;

import java.time.LocalDate;
import java.time.LocalTime;

import edu.ieu.gpaplanner.plan.PlanCourse;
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
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/**
 * Bir plan dersinin sınavı. Tarih ve saat Europe/Istanbul saatine göredir. Ders (ya da plan) silinince
 * veritabanı bunu da siler.
 */
@Entity
@Table(name = "exams")
public class Exam {

    public static final int MAX_LOCATION = 100;
    public static final int MAX_NOTE = 500;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private PlanCourse course;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ExamType type;

    @Column(name = "exam_date", nullable = false)
    private LocalDate date;

    @Column(name = "start_time")
    private LocalTime time;

    @Column(length = MAX_LOCATION)
    private String location;

    @Column(length = MAX_NOTE)
    private String note;

    protected Exam() {
        // JPA için gerekli boş yapıcı
    }

    Exam(PlanCourse course) {
        this.course = course;
    }

    void update(PlanCourse course, ExamType type, LocalDate date, LocalTime time, String location, String note) {
        this.course = course;
        this.type = type;
        this.date = date;
        this.time = time;
        this.location = blankToNull(location);
        this.note = blankToNull(note);
    }

    private static String blankToNull(String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }

    public Long getId() {
        return id;
    }

    public PlanCourse getCourse() {
        return course;
    }

    public ExamType getType() {
        return type;
    }

    public LocalDate getDate() {
        return date;
    }

    public LocalTime getTime() {
        return time;
    }

    public String getLocation() {
        return location;
    }

    public String getNote() {
        return note;
    }
}
