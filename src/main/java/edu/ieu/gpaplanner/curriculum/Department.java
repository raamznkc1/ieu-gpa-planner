package edu.ieu.gpaplanner.curriculum;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/**
 * Bir lisans bölümü, ör. Bilgisayar Mühendisliği. Veriler src/main/resources/curriculum/*.json
 * dosyalarından açılışta yüklenir (bkz. {@link CurriculumLoader}); kullanıcılar değiştiremez.
 */
@Entity
@Table(name = "departments")
public class Department {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Kısa ad, ör. "ce"; JSON dosyasının adıyla aynıdır. */
    @Column(nullable = false, unique = true, length = 10)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 100)
    private String nameEn;

    @Column(nullable = false, length = 200)
    private String sourceUrl;

    /** Yüklenen JSON dosyasının SHA-256 özeti; dosya değişmediyse yeniden yüklenmez. */
    @Column(nullable = false, length = 64)
    private String dataHash;

    @OneToMany(mappedBy = "department", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("firstYear DESC")
    private List<Curriculum> curricula = new ArrayList<>();

    protected Department() {
        // JPA için gerekli boş yapıcı
    }

    public Department(String code, String name, String nameEn, String sourceUrl, String dataHash) {
        this.code = code;
        this.name = name;
        this.nameEn = nameEn;
        this.sourceUrl = sourceUrl;
        this.dataHash = dataHash;
    }

    public void addCurriculum(Curriculum curriculum) {
        curricula.add(curriculum);
        curriculum.setDepartment(this);
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getNameEn() {
        return nameEn;
    }

    public String getSourceUrl() {
        return sourceUrl;
    }

    public String getDataHash() {
        return dataHash;
    }

    void setDataHash(String dataHash) {
        this.dataHash = dataHash;
    }

    public List<Curriculum> getCurricula() {
        return curricula;
    }
}
