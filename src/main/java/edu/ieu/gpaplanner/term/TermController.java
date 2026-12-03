package edu.ieu.gpaplanner.term;

import java.net.URI;
import java.util.List;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Dönemler (/api/terms) ve dönem içindeki ders notları (/api/terms/{id}/grades).
 */
@RestController
@RequestMapping("/api/terms")
public class TermController {

    private final TermService service;

    public TermController(TermService service) {
        this.service = service;
    }

    @GetMapping
    public List<TermResponse> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public TermResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<TermResponse> create(@Valid @RequestBody TermRequest request) {
        TermResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/terms/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public TermResponse update(@PathVariable Long id, @Valid @RequestBody TermRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{termId}/grades")
    public ResponseEntity<TermResponse.GradeResponse> addGrade(
            @PathVariable Long termId, @Valid @RequestBody GradeRequest request) {
        TermResponse.GradeResponse created = service.addGrade(termId, request);
        return ResponseEntity.created(URI.create("/api/terms/" + termId + "/grades/" + created.id()))
                .body(created);
    }

    @PutMapping("/{termId}/grades/{gradeId}")
    public TermResponse.GradeResponse updateGrade(
            @PathVariable Long termId, @PathVariable Long gradeId, @Valid @RequestBody GradeRequest request) {
        return service.updateGrade(termId, gradeId, request);
    }

    @DeleteMapping("/{termId}/grades/{gradeId}")
    public ResponseEntity<Void> deleteGrade(@PathVariable Long termId, @PathVariable Long gradeId) {
        service.deleteGrade(termId, gradeId);
        return ResponseEntity.noContent().build();
    }
}
