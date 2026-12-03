package edu.ieu.gpaplanner.term;

import java.util.ArrayList;
import java.util.List;

import edu.ieu.gpaplanner.user.AppUser;
import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/**
 * Bir akademik dönem, ör. 2025-2026 Güz. İçinde o dönem alınan derslerin notları vardır.
 */
@Entity
@Table(name = "terms")
public class Term {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Dönemin sahibi; herkes yalnızca kendi dönemlerini görür. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private AppUser owner;

    /** Akademik yılın başladığı yıl: 2025 → "2025-2026". */
    @Column(nullable = false)
    private int academicYear;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Season season;

    @OneToMany(mappedBy = "term", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("courseCode")
    private List<GradeEntry> grades = new ArrayList<>();

    protected Term() {
        // JPA için gerekli boş yapıcı
    }

    public Term(AppUser owner, int academicYear, Season season) {
        this.owner = owner;
        this.academicYear = academicYear;
        this.season = season;
    }

    /** Dönemleri kronolojik sıralamak için anahtar: büyük olan daha yeni. */
    public int order() {
        return academicYear * 10 + season.ordinal();
    }

    /** "2025-2026 Güz" */
    public String label() {
        return academicYear + "-" + (academicYear + 1) + " " + season.label();
    }

    public Long getId() {
        return id;
    }

    public AppUser getOwner() {
        return owner;
    }

    public int getAcademicYear() {
        return academicYear;
    }

    public void setAcademicYear(int academicYear) {
        this.academicYear = academicYear;
    }

    public Season getSeason() {
        return season;
    }

    public void setSeason(Season season) {
        this.season = season;
    }

    public List<GradeEntry> getGrades() {
        return grades;
    }

    public void addGrade(GradeEntry entry) {
        grades.add(entry);
        entry.setTerm(this);
    }

    public void removeGrade(GradeEntry entry) {
        grades.remove(entry);
        entry.setTerm(null);
    }
}
