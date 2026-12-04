package edu.ieu.gpaplanner.curriculum;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Bölümler ve öğretim programları (salt okunur). */
@RestController
@RequestMapping("/api/curricula")
public class CurriculumController {

    private final CurriculumService service;

    public CurriculumController(CurriculumService service) {
        this.service = service;
    }

    @GetMapping
    public List<CurriculumResponse.DepartmentSummary> list() {
        return service.listDepartments();
    }

    @GetMapping("/{department}/{curriculum}")
    public CurriculumResponse.Detail get(@PathVariable String department, @PathVariable String curriculum) {
        return service.get(department, curriculum);
    }
}
