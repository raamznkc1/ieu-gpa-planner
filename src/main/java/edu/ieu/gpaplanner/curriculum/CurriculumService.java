package edu.ieu.gpaplanner.curriculum;

import java.text.Collator;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import edu.ieu.gpaplanner.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Yüklenmiş müfredatları okur (salt okunur). */
@Service
@Transactional(readOnly = true)
public class CurriculumService {

    private static final Collator TURKISH = Collator.getInstance(Locale.of("tr", "TR"));

    private final DepartmentRepository departments;

    public CurriculumService(DepartmentRepository departments) {
        this.departments = departments;
    }

    /** Bölümler (Türkçe ada göre sıralı) ve her birinin öğretim programları. */
    public List<CurriculumResponse.DepartmentSummary> listDepartments() {
        return departments.findAll().stream()
                .sorted(Comparator.comparing(Department::getName, TURKISH))
                .map(d -> new CurriculumResponse.DepartmentSummary(d.getCode(), d.getName(), d.getNameEn(),
                        d.getLevel(), d.getFaculty(), d.getFacultyEn(),
                        d.getCurricula().stream().map(CurriculumResponse.ProgramSummary::from).toList()))
                .toList();
    }

    /** Tanıtım sayfasındaki sayılar; yüklenen verilerden. */
    public CurriculumResponse.Counts counts() {
        List<Department> all = departments.findAll();
        return new CurriculumResponse.Counts(all.size(),
                (int) all.stream().map(Department::getFaculty).distinct().count());
    }

    /** Bir programın dönem dersleri ve seçmeli/GEC havuzları. */
    public CurriculumResponse.Detail get(String departmentCode, String curriculumCode) {
        Curriculum curriculum = find(departmentCode, curriculumCode);
        Department d = curriculum.getDepartment();

        Map<String, CurriculumResponse.Pool> pools = new LinkedHashMap<>();
        for (PoolCourse p : curriculum.getPoolCourses()) {
            pools.computeIfAbsent(p.getPoolKey(),
                            key -> new CurriculumResponse.Pool(key, p.getPoolName(), new ArrayList<>()))
                    .courses().add(new CurriculumResponse.PoolEntry(p.getCode(), p.getName(), p.getEcts()));
        }
        return new CurriculumResponse.Detail(
                d.getCode(), d.getName(),
                CurriculumResponse.ProgramSummary.from(curriculum),
                curriculum.getCourses().stream().map(CurriculumResponse.Course::from).toList(),
                List.copyOf(pools.values()));
    }

    /** "Yakında" olanlar dahil: eski planlarda bölüm ve müfredat adını göstermek için. */
    public Optional<Curriculum> findListed(String departmentCode, String curriculumCode) {
        return departments.findByCode(departmentCode)
                .flatMap(d -> d.getCurricula().stream().filter(c -> c.getCode().equals(curriculumCode)).findFirst());
    }

    /** Programı bulur; yoksa 404. */
    public Curriculum find(String departmentCode, String curriculumCode) {
        return departments.findByCode(departmentCode)
                .flatMap(d -> d.getCurricula().stream().filter(c -> c.isAvailable() && c.getCode().equals(curriculumCode))
                        .findFirst())
                .orElseThrow(() -> new NotFoundException(
                        "Müfredat bulunamadı: " + departmentCode + "/" + curriculumCode));
    }
}
