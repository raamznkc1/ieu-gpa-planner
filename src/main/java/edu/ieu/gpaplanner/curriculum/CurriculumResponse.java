package edu.ieu.gpaplanner.curriculum;

import java.util.List;

/** /api/curricula cevapları. */
public final class CurriculumResponse {

    private CurriculumResponse() {
    }

    public record Counts(int programs, int faculties) {
    }

    public record DepartmentSummary(String code, String name, String nameEn, Level level, String faculty,
            String facultyEn, List<ProgramSummary> curricula) {
    }

    public record ProgramSummary(String code, String label, String area, String areaEn, int firstYear, Integer lastYear, int totalEcts,
            boolean available, Integer statedTotalEcts) {

        static ProgramSummary from(Curriculum c) {
            return new ProgramSummary(c.getCode(), c.getLabel(), c.getArea(), c.getAreaEn(), c.getFirstYear(), c.getLastYear(), c.getTotalEcts(),
                    c.isAvailable(), c.getStatedTotalEcts());
        }
    }

    public record Detail(String departmentCode, String departmentName, ProgramSummary curriculum,
            List<Course> courses, List<Pool> pools) {
    }

    /** Dönem satırı; {@code poolKey} seçmeli/GEC yerlerinde dolu. */
    public record Course(int semester, String code, String name, int ects, CourseType type, String poolKey,
            boolean graded) {

        static Course from(CurriculumCourse c) {
            return new Course(c.getSemester(), c.getCode(), c.getName(), c.getEcts(), c.getType(), c.getPoolKey(),
                    c.isGraded());
        }
    }

    public record Pool(String key, String name, List<PoolEntry> courses) {
    }

    public record PoolEntry(String code, String name, int ects) {
    }
}
