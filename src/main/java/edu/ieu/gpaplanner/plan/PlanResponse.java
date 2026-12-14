package edu.ieu.gpaplanner.plan;

import java.util.List;
import java.util.Set;

import edu.ieu.gpaplanner.curriculum.CourseType;
import edu.ieu.gpaplanner.grade.LetterGrade;

/**
 * Öğrencinin planı: seçili bölüm/program, başlangıç yılı ve tüm dersler (dönem ve sıraya göre).
 *
 * @param startYear 1. dönemin başladığı akademik yıl (ör. 2023 → 2023-24 Güz); bilinmiyorsa {@code null}
 */
public record PlanResponse(
        String departmentCode,
        String departmentName,
        String curriculumCode,
        String curriculumLabel,
        /* Alanlı programlarda alanın Türkçe ve İngilizce adı; değilse null. */
        String curriculumArea,
        String curriculumAreaEn,
        Integer startYear,
        List<CourseResponse> courses
) {

    /**
     * @param curriculumRow müfredattan mı geldi (silinemez)
     * @param editable      kod/ad/AKTS değiştirilebilir mi (seçmeli/GEC yeri ya da ekstra ders)
     */
    public record CourseResponse(
            Long id,
            int semester,
            String slotCode,
            CourseType slotType,
            String poolKey,
            String courseCode,
            String courseName,
            int ects,
            PlanStatus status,
            LetterGrade grade,
            boolean curriculumRow,
            boolean editable,
            CourseSource source,
            /* false: yalnızca S/U (staj ya da öğrencinin seçimi) */
            boolean graded
    ) {

        static CourseResponse from(PlanCourse c, Set<String> ungraded) {
            return new CourseResponse(c.getId(), c.getSemester(), c.getSlotCode(), c.getSlotType(), c.getPoolKey(),
                    c.getCourseCode(), c.getCourseName(), c.getEcts(), c.getStatus(), c.getGrade(),
                    c.isCurriculumRow(), c.isEditable(), c.getSource(),
                    c.isGraded(ungraded));
        }
    }
}
