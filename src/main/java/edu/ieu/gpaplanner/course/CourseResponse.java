package edu.ieu.gpaplanner.course;

/**
 * API'nin istemciye döndürdüğü ders bilgisi.
 */
public record CourseResponse(Long id, String code, String name, int ects) {

    static CourseResponse from(Course course) {
        return new CourseResponse(course.getId(), course.getCode(), course.getName(), course.getEcts());
    }
}
