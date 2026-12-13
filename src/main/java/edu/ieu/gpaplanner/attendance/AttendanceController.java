package edu.ieu.gpaplanner.attendance;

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

/** Devamsızlık takibi (/api/attendance). */
@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService service;

    public AttendanceController(AttendanceService service) {
        this.service = service;
    }

    @GetMapping
    public AttendanceResponses.Overview overview() {
        return service.overview();
    }

    @GetMapping("/courses/{courseId}/settings")
    public AttendanceResponses.Settings settings(@PathVariable Long courseId) {
        return service.getSettings(courseId);
    }

    @PutMapping("/courses/{courseId}/settings")
    public AttendanceResponses.Settings saveSettings(@PathVariable Long courseId,
            @Valid @RequestBody AttendanceRequests.Settings request) {
        return service.saveSettings(courseId, request);
    }

    @PostMapping("/courses/{courseId}/absences")
    public ResponseEntity<AttendanceResponses.Entry> addAbsence(@PathVariable Long courseId,
            @Valid @RequestBody AttendanceRequests.NewAbsence request) {
        AttendanceResponses.Entry created = service.addAbsence(courseId, request);
        return ResponseEntity.created(URI.create("/api/attendance/absences/" + created.id())).body(created);
    }

    @PutMapping("/absences/{id}")
    public AttendanceResponses.Entry updateAbsence(@PathVariable Long id,
            @Valid @RequestBody AttendanceRequests.NewAbsence request) {
        return service.updateAbsence(id, request);
    }

    @DeleteMapping("/absences/{id}")
    public ResponseEntity<Void> deleteAbsence(@PathVariable Long id) {
        service.deleteAbsence(id);
        return ResponseEntity.noContent().build();
    }
}
