package edu.ieu.gpaplanner.curriculum;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

/** Açılışta curriculum/*.json dosyalarının veritabanına yüklendiğini doğrular. */
@SpringBootTest
@Transactional
class CurriculumLoaderTest {

    @Autowired
    private DepartmentRepository departments;

    @Autowired
    private CurriculumLoader loader;

    private Curriculum curriculum(String department, String code) {
        return departments.findByCode(department).orElseThrow().getCurricula().stream()
                .filter(c -> c.getCode().equals(code))
                .findFirst().orElseThrow();
    }

    private static final List<String> CODES = List.of(
            "ce", "se", "ie", "eee", "fe", "cive", "me", "gbe", "bme", "mce", "ae",
            "eco", "ba", "log", "psir", "itf", "acc",
            "math", "psy", "eti", "soc", "phys",
            "nurs", "physio", "diet", "gastro", "law",
            "id", "vcd", "arch", "tfd", "iaed", "pra", "nmc", "cdm",
            "sqarm", "sqahr", "sqaft", "sqalog", "sqacp",
            "bank", "cp", "ft", "graphic", "intdes", "consttec", "ohs", "archres", "furdec", "mv", "rtv", "aviation",
            "cabin", "tourism", "uic",
            "mds", "eldercare", "paramedic", "imaging", "medlab", "pt", "optics", "childdev");

    /** MYO programları: müfredat 2024'te, bir kısmında ayrıca 2026'da değişti. */
    private static final List<String> MYO_2026 = List.of("bank", "cp", "intdes", "consttec", "archres", "tourism");

    private static final List<String> MYO_2024 = List.of(
            "ft", "graphic", "ohs", "furdec", "mv", "rtv", "aviation", "cabin", "uic");

    @Test
    void allDepartmentsAreLoadedWithTheirCurricula() {
        assertThat(departments.findAll())
                .extracting(Department::getCode)
                .containsExactlyInAnyOrderElementsOf(CODES);
        for (Department d : departments.findAll()) {
            List<String> expected = switch (d.getCode()) {
                case "law" -> List.of("2025", "2022", "2016", "2013");
                case "physio", "diet" -> List.of("2025", "2020");
                // Alanlı programlarda giriş yılı başına alan başına bir müfredat
                case "id" -> List.of("2025-dm", "2025-pd", "2020-dm", "2020-pd", "2013-dm", "2013-pd");
                case "tfd" -> List.of("2025-fm", "2025-fd", "2020-fm", "2020-fd", "2013-fm", "2013-fd");
                case "vcd" -> List.of("2025-md", "2020-md", "2013-md");
                case "nmc" -> List.of("2025", "2020", "2013-ram", "2013-n", "2013-b");
                default -> MYO_2026.contains(d.getCode()) ? List.of("2026", "2024", "2020", "2013")
                        : MYO_2024.contains(d.getCode()) ? List.of("2024", "2020", "2013")
                        : d.getLevel() == Level.ON_LISANS ? List.of("2020", "2013")
                        : List.of("2025", "2020", "2013");
            };
            assertThat(d.getCurricula()).extracting(Curriculum::getCode).containsExactlyElementsOf(expected);
            for (Curriculum c : d.getCurricula().stream().filter(Curriculum::isAvailable).toList()) {
                int terms = d.getLevel() == Level.ON_LISANS ? 4 : 8;
                assertThat(c.getCourses().stream().map(CurriculumCourse::getSemester).distinct())
                        .containsExactlyInAnyOrderElementsOf(IntStream.rangeClosed(1, terms).boxed().toList());
                int sum = c.getCourses().stream().mapToInt(CurriculumCourse::getEcts).sum();
                assertThat(sum).isEqualTo(c.getTotalEcts());
            }
        }
    }

    /** Toplamı resmi toplamla açıklanamayacak biçimde tutmayanlar "yakında" (bkz. scripts/fetch-curriculum.mjs). */
    @Test
    void curriculaThatMissTheOfficialTotalAreNotPublished() {
        assertThat(departments.findAll().stream()
                .flatMap(d -> d.getCurricula().stream()
                        .filter(c -> !c.isAvailable())
                        .map(c -> d.getCode() + "/" + c.getCode())))
                .containsExactly("law/2013");
    }

    @Test
    void curriculaWhosePageContradictsItsTableCarryTheStatedTotal() {
        for (String department : List.of("ae", "eee", "me")) {
            Curriculum c = curriculum(department, "2020");
            assertThat(c.getStatedTotalEcts()).isEqualTo(240);
            assertThat(c.getTotalEcts()).isNotEqualTo(240);
        }
        assertThat(curriculum("ce", "2020").getStatedTotalEcts()).isNull();
    }

    /** Ön lisans mezuniyet koşulu 120 AKTS; tablosu farklı toplam verenler bunu uyarı olarak taşır. */
    @Test
    void associateCurriculaThatMissTheRequirementCarryIt() {
        for (Department d : departments.findAll()) {
            if (d.getLevel() != Level.ON_LISANS) {
                continue;
            }
            for (Curriculum c : d.getCurricula()) {
                assertThat(c.getStatedTotalEcts())
                        .as("%s/%s", d.getCode(), c.getCode())
                        .isEqualTo(c.getTotalEcts() == 120 ? null : Integer.valueOf(120));
            }
        }
        assertThat(curriculum("cabin", "2013").getTotalEcts()).isEqualTo(119);
    }

    @Test
    void alternativeGecSlotIsCountedOnce() {
        Curriculum pra = curriculum("pra", "2025");
        assertThat(pra.getTotalEcts()).isEqualTo(240);
        assertThat(pra.getCourses()).filteredOn(c -> c.getSemester() == 2)
                .extracting(CurriculumCourse::getCode)
                .contains("POOL 001")
                .doesNotContain("POOL 002", "POOL 003", "POOL 005");
    }

    @Test
    void computerEngineering2025HasCompulsoryAndElectiveCourses() {
        Curriculum ce = curriculum("ce", "2025");
        assertThat(ce.getDepartment().getName()).isEqualTo("Bilgisayar Mühendisliği");
        assertThat(ce.getFirstYear()).isEqualTo(2025);
        assertThat(ce.getLastYear()).isNull();
        assertThat(ce.getTotalEcts()).isEqualTo(240);

        CurriculumCourse first = ce.getCourses().getFirst();
        assertThat(first.getCode()).isEqualTo("SE 115");
        assertThat(first.getName()).isEqualTo("Introduction to Programming I");
        assertThat(first.getEcts()).isEqualTo(6);
        assertThat(first.getSemester()).isEqualTo(1);
        assertThat(first.getType()).isEqualTo(CourseType.COMPULSORY);
        assertThat(first.getPoolKey()).isNull();

        CurriculumCourse elective = ce.getCourses().stream()
                .filter(c -> c.getCode().equals("ELEC 001")).findFirst().orElseThrow();
        assertThat(elective.getType()).isEqualTo(CourseType.ELECTIVE);
        assertThat(elective.getPoolKey()).isEqualTo("ELECTIVE");
        assertThat(elective.getSemester()).isEqualTo(7);

        assertThat(ce.getPoolCourses())
                .filteredOn(p -> p.getPoolKey().equals("ELECTIVE"))
                .extracting(PoolCourse::getCode)
                .contains("CE 304", "CE 477");
    }

    @Test
    void pre2025CurriculumHasGeneralEducationPools() {
        Curriculum ce = curriculum("ce", "2020");
        assertThat(ce.getFirstYear()).isEqualTo(2020);
        assertThat(ce.getLastYear()).isEqualTo(2024);

        CurriculumCourse pool = ce.getCourses().stream()
                .filter(c -> c.getCode().equals("POOL 003")).findFirst().orElseThrow();
        assertThat(pool.getType()).isEqualTo(CourseType.POOL);
        assertThat(pool.getPoolKey()).isEqualTo("POOL 003");

        List<PoolCourse> economics = ce.getPoolCourses().stream()
                .filter(p -> p.getPoolKey().equals("POOL 003")).toList();
        assertThat(economics).isNotEmpty();
        assertThat(economics).extracting(PoolCourse::getPoolName).containsOnly("GED - Social Sciences A: Economics");
    }

    @Test
    void olderCurriculaKeepTheOfficialEctsTotal() {
        assertThat(curriculum("se", "2013").getTotalEcts()).isEqualTo(239);
        assertThat(curriculum("eee", "2013").getTotalEcts()).isEqualTo(238);
    }

    @Test
    void internshipsAndSummerTrainingsAreUngraded() {
        for (Department d : departments.findAll()) {
            for (Curriculum c : d.getCurricula()) {
                assertThat(c.getCourses())
                        .filteredOn(course -> course.getName().matches(".*(Internship|Summer Training).*"))
                        .allSatisfy(course -> assertThat(course.isGraded())
                                .as("%s/%s %s", d.getCode(), c.getCode(), course.getCode())
                                .isFalse());
            }
        }
        assertThat(curriculum("me", "2013").getCourses())
                .filteredOn(course -> !course.isGraded())
                .extracting(CurriculumCourse::getCode)
                .contains("ST 200", "ST 300");
    }

    @Test
    void everyElectiveSlotHasAPoolToChooseFrom() {
        for (Department d : departments.findAll()) {
            for (Curriculum c : d.getCurricula()) {
                var poolKeys = c.getPoolCourses().stream().map(PoolCourse::getPoolKey).collect(Collectors.toSet());
                assertThat(c.getCourses())
                        .filteredOn(course -> course.getType() != CourseType.COMPULSORY)
                        .allSatisfy(course -> assertThat(poolKeys)
                                .as("%s/%s %s", d.getCode(), c.getCode(), course.getCode())
                                .contains(course.getPoolKey()));
            }
        }
    }

    @Test
    void departmentsCarryLevelAndFaculty() {
        assertThat(departments.findAll()).allSatisfy(d -> {
            assertThat(d.getFaculty()).isNotBlank();
            assertThat(d.getFacultyEn()).isNotBlank();
        });
        assertThat(departments.findAll()).filteredOn(d -> d.getLevel() == Level.ON_LISANS).hasSize(28);
    }

    @Test
    void unchangedFilesAreNotReloaded() throws Exception {
        Long id = departments.findByCode("ce").orElseThrow().getId();

        assertThat(loader.load()).isZero();
        assertThat(departments.findByCode("ce").orElseThrow().getId()).isEqualTo(id);
        assertThat(departments.count()).isEqualTo(CODES.size());
    }

    @Test
    void changedFileReplacesTheDepartment() throws Exception {
        Department ce = departments.findByCode("ce").orElseThrow();
        ce.setDataHash("eski");
        departments.flush();

        assertThat(loader.load()).isEqualTo(1);
        Department reloaded = departments.findByCode("ce").orElseThrow();
        assertThat(reloaded.getId()).isNotEqualTo(ce.getId());
        assertThat(reloaded.getDataHash()).isNotEqualTo("eski");
        assertThat(departments.count()).isEqualTo(CODES.size());
    }
}
