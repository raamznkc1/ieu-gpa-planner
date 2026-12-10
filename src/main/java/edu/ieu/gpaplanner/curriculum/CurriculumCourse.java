package edu.ieu.gpaplanner.curriculum;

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
 * Müfredatta bir dönemin (1–8) bir satırı: zorunlu ders ya da seçmeli/GEC ders yeri.
 */
@Entity
@Table(name = "curriculum_courses")
public class CurriculumCourse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "curriculum_id", nullable = false)
    private Curriculum curriculum;

    /** 1–8: 1. yıl güz = 1, 1. yıl bahar = 2, ... */
    @Column(nullable = false)
    private int semester;

    /** Dönem içindeki sıra (sitedeki sırayla aynı). */
    @Column(name = "position_no", nullable = false)
    private int position;

    /** Ders kodu, ör. "SE 115"; yer tutucularda "ELEC 001", "TMD 001", "POOL 003". */
    @Column(nullable = false, length = 20)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false)
    private int ects;

    @Enumerated(EnumType.STRING)
    @Column(name = "course_type", nullable = false, length = 12)
    private CourseType type;

    /** Seçmeli/GEC yerini dolduran havuzun anahtarı (ör. "ELECTIVE", "POOL 003"); zorunlu derste {@code null}. */
    @Column(length = 20)
    private String poolKey;

    /** false: harf notu yok, S/U ile notlanır (staj). null (eski satır) = notlu. */
    @Column
    private Boolean graded;

    protected CurriculumCourse() {
        // JPA için gerekli boş yapıcı
    }

    public CurriculumCourse(int semester, int position, String code, String name, int ects, CourseType type,
            String poolKey, boolean graded) {
        this.graded = graded;
        this.semester = semester;
        this.position = position;
        this.code = code;
        this.name = name;
        this.ects = ects;
        this.type = type;
        this.poolKey = poolKey;
    }

    public Long getId() {
        return id;
    }

    public Curriculum getCurriculum() {
        return curriculum;
    }

    void setCurriculum(Curriculum curriculum) {
        this.curriculum = curriculum;
    }

    public int getSemester() {
        return semester;
    }

    public int getPosition() {
        return position;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public int getEcts() {
        return ects;
    }

    public CourseType getType() {
        return type;
    }

    public boolean isGraded() {
        return !Boolean.FALSE.equals(graded);
    }

    public String getPoolKey() {
        return poolKey;
    }
}
