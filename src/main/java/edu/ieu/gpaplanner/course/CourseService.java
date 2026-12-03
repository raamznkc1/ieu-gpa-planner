package edu.ieu.gpaplanner.course;

import java.util.List;
import java.util.Locale;

import edu.ieu.gpaplanner.common.ConflictException;
import edu.ieu.gpaplanner.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Derslerle ilgili iş kuralları burada.
 */
@Service
@Transactional
public class CourseService {

    private final CourseRepository repository;

    public CourseService(CourseRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> findAll() {
        return repository.findAll().stream().map(CourseResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CourseResponse findById(Long id) {
        return CourseResponse.from(getCourse(id));
    }

    public CourseResponse create(CourseRequest request) {
        String code = normalizeCode(request.code());
        if (repository.existsByCode(code)) {
            throw new ConflictException("Bu kodla bir ders zaten var: " + code);
        }
        Course course = new Course(code, request.name().trim(), request.ects());
        return CourseResponse.from(repository.save(course));
    }

    public CourseResponse update(Long id, CourseRequest request) {
        Course course = getCourse(id);
        String code = normalizeCode(request.code());
        if (repository.existsByCodeAndIdNot(code, id)) {
            throw new ConflictException("Bu kodla bir ders zaten var: " + code);
        }
        course.setCode(code);
        course.setName(request.name().trim());
        course.setEcts(request.ects());
        return CourseResponse.from(course);
    }

    public void delete(Long id) {
        repository.delete(getCourse(id));
    }

    private Course getCourse(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Ders bulunamadı: id=" + id));
    }

    /** " se  115 " -> "SE 115": boşlukları düzeltir, büyük harfe çevirir. */
    private static String normalizeCode(String code) {
        return code.trim().replaceAll("\\s+", " ").toUpperCase(Locale.ROOT);
    }
}
