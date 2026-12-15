package edu.ieu.gpaplanner.curriculum;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Bir seçmeli/GEC havuzundaki ders, ör. "ELECTIVE" havuzunda CE 304. Müfredattaki ELEC/TMD/POOL
 * yerleri bu derslerden biriyle doldurulur.
 */
@Entity
@Table(name = "pool_courses")
public class PoolCourse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "curriculum_id", nullable = false)
    private Curriculum curriculum;

    /** Havuz anahtarı: "ELECTIVE", "COMPLEMENTARY", "RESTRICTED" ya da "POOL 003" gibi. */
    @Column(nullable = false, length = 20)
    private String poolKey;

    /** Havuzun sitedeki adı, ör. "Elective Courses", "GED - Social Sciences A: Economics". */
    @Column(nullable = false, length = 100)
    private String poolName;

    @Column(nullable = false, length = 20)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false)
    private int ects;

    protected PoolCourse() {
        // JPA için gerekli boş yapıcı
    }

    public PoolCourse(String poolKey, String poolName, String code, String name, int ects) {
        this.poolKey = poolKey;
        this.poolName = poolName;
        this.code = code;
        this.name = name;
        this.ects = ects;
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

    public String getPoolKey() {
        return poolKey;
    }

    public String getPoolName() {
        return poolName;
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
}
