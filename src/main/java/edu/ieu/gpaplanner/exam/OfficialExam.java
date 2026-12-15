package edu.ieu.gpaplanner.exam;

import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/**
 * Üniversitenin yayımladığı sınav programındaki bir satır (yönetici yükler). Derse kodla bağlanır; programdaki
 * dersi bu dönem alan herkesin takviminde salt okunur olarak görünür.
 */
@Entity
@Table(name = "official_exams", indexes = @Index(columnList = "courseCode"))
public class OfficialExam {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Normalleştirilmiş ders kodu ("SE 115"). */
    @Column(nullable = false, length = 20)
    private String courseCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ExamType type;

    @Column(name = "exam_date", nullable = false)
    private LocalDate date;

    @Column(name = "start_time")
    private LocalTime time;

    @Column(length = Exam.MAX_LOCATION)
    private String location;

    protected OfficialExam() {
        // JPA için gerekli boş yapıcı
    }

    OfficialExam(String courseCode, ExamType type, LocalDate date, LocalTime time, String location) {
        this.courseCode = courseCode;
        this.type = type;
        this.date = date;
        this.time = time;
        this.location = location == null || location.isBlank() ? null : location.strip();
    }

    public Long getId() {
        return id;
    }

    public String getCourseCode() {
        return courseCode;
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
}
