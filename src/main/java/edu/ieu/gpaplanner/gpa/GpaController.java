package edu.ieu.gpaplanner.gpa;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * GNO özeti (/api/gpa) ve simülasyon (/api/gpa/simulate).
 */
@RestController
@RequestMapping("/api/gpa")
public class GpaController {

    private final GpaService service;

    public GpaController(GpaService service) {
        this.service = service;
    }

    @GetMapping
    public GpaSummary summary() {
        return service.summary();
    }

    @PostMapping("/simulate")
    public SimulationResult simulate(@Valid @RequestBody SimulationRequest request) {
        return service.simulate(request);
    }
}
