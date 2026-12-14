package edu.ieu.gpaplanner.plan;

import java.net.URI;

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

/** Öğrencinin ders planı (/api/plan) ve plandaki dersler (/api/plan/courses). */
@RestController
@RequestMapping("/api/plan")
public class PlanController {

    private final PlanService service;

    public PlanController(PlanService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<PlanResponse> get() {
        // Yeni kullanıcıda plan yoktur: hata değildir (404 tarayıcı konsoluna hata yazdırır)
        return service.find().map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping
    public PlanResponse choose(@Valid @RequestBody PlanRequests.ChooseCurriculum request) {
        return service.choose(request);
    }

    /** Bölüm/müfredat değişikliği uygulanırsa ne olacağı (veritabanını değiştirmez). */
    @PostMapping("/preview")
    public SwitchPreview previewChoose(@Valid @RequestBody PlanRequests.ChooseCurriculum request) {
        return service.previewChoose(request);
    }

    @PostMapping("/courses")
    public ResponseEntity<PlanResponse.CourseResponse> addCourse(@Valid @RequestBody PlanRequests.AddCourse request) {
        PlanResponse.CourseResponse created = service.addCourse(request);
        return ResponseEntity.created(URI.create("/api/plan/courses/" + created.id())).body(created);
    }

    @PutMapping("/courses/{id}")
    public PlanResponse.CourseResponse updateCourse(@PathVariable Long id,
            @Valid @RequestBody PlanRequests.UpdateCourse request) {
        return service.updateCourse(id, request);
    }

    @PostMapping("/courses/{id}/retake")
    public ResponseEntity<PlanResponse.CourseResponse> retake(@PathVariable Long id,
            @Valid @RequestBody PlanRequests.Retake request) {
        PlanResponse.CourseResponse created = service.retake(id, request);
        return ResponseEntity.created(URI.create("/api/plan/courses/" + created.id())).body(created);
    }

    @PutMapping("/start-year")
    public PlanResponse setStartYear(@Valid @RequestBody PlanRequests.StartYear request) {
        return service.setStartYear(request);
    }

    /** Transkript önizlemesi (veritabanını değiştirmez). */
    @PostMapping("/import/preview")
    public TranscriptImportResponse previewImport(@Valid @RequestBody PlanRequests.ImportTranscript request) {
        return service.previewImport(request);
    }

    /** Transkripti plana işler; güncel planı döndürür. */
    @PostMapping("/import")
    public PlanResponse applyImport(@Valid @RequestBody PlanRequests.ImportTranscript request) {
        return service.applyImport(request);
    }

    /** Transkriptten gelen verileri kaldırır; elle girilenler kalır. */
    @DeleteMapping("/import")
    public PlanResponse clearImport() {
        return service.clearImport();
    }

    /** Planı müfredatın boş haline döndürür. */
    @PostMapping("/reset")
    public PlanResponse reset() {
        return service.reset();
    }

    @DeleteMapping("/courses/{id}")
    public ResponseEntity<Void> deleteCourse(@PathVariable Long id) {
        service.deleteCourse(id);
        return ResponseEntity.noContent().build();
    }
}
