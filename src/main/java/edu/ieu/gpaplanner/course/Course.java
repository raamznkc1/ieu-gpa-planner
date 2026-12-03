package edu.ieu.gpaplanner.course;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Veritabanındaki "courses" tablosunun bir satırını temsil eder.
 */
@Entity
@Table(name = "courses")
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Ders kodu, ör. "SE 115". Her ders için benzersizdir. */
    @Column(nullable = false, unique = true, length = 20)
    private String code;

    /** Ders adı, ör. "Introduction to Programming I". */
    @Column(nullable = false, length = 150)
    private String name;

    /** Dersin AKTS (ECTS) kredisi. */
    @Column(nullable = false)
    private int ects;

    protected Course() {
        // JPA için gerekli boş yapıcı
    }

    public Course(String code, String name, int ects) {
        this.code = code;
        this.name = name;
        this.ects = ects;
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public int getEcts() {
        return ects;
    }

    public void setEcts(int ects) {
        this.ects = ects;
    }
}
