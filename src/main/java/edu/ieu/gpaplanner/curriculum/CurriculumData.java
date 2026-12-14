package edu.ieu.gpaplanner.curriculum;

import java.util.List;

/**
 * src/main/resources/curriculum/&lt;bölüm&gt;.json dosyalarının biçimi
 * (scripts/fetch-curriculum.mjs tarafından üretilir).
 */
public final class CurriculumData {

    private CurriculumData() {
    }

    public record DepartmentFile(String key, String name, String nameEn, Level level, String faculty, String facultyEn,
            String source, List<Program> curricula, List<Unavailable> unavailable) {
    }

    /** Doğrulanamadığı için dersleri yayınlanmayan müfredat. */
    public record Unavailable(String id, String label, String area, String areaEn, int firstYear, Integer lastYear) {
    }

    public record Program(String id, String label, String area, String areaEn, int firstYear, Integer lastYear,
            String sourceUrl, String sourceTitle, int totalEcts, Integer statedTotalEcts, List<Course> courses, List<Pool> pools) {
    }

    public record Course(String code, String name, int ects, int semester, CourseType type, String pool,
            Boolean graded) {
    }

    public record Pool(String key, String name, List<PoolEntry> courses) {
    }

    public record PoolEntry(String code, String name, int ects) {
    }
}
