package edu.ieu.gpaplanner.gpa;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

import edu.ieu.gpaplanner.common.BadRequestException;
import edu.ieu.gpaplanner.common.NotFoundException;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Kayıtlı kullanıcının adlı simülasyon senaryoları: GET liste, PUT aynı adla kaydet (varsa üzerine yazar),
 * DELETE sil. Misafirde bu uçlar 403; misafir senaryoları tarayıcıda tutulur.
 */
@RestController
@RequestMapping("/api/gpa/scenarios")
@Transactional
public class ScenarioController {

    static final int MAX_SCENARIOS = 20;

    private final SimulationScenarioRepository scenarios;
    private final CurrentUser currentUser;
    private final Clock clock;

    public ScenarioController(SimulationScenarioRepository scenarios, CurrentUser currentUser, Clock clock) {
        this.scenarios = scenarios;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    public record ScenarioRequest(
            @NotBlank(message = "Senaryo adı boş olamaz")
            @Size(max = SimulationScenario.MAX_NAME, message = "Senaryo adı en fazla 60 karakter olabilir")
            String name,

            @NotBlank(message = "Senaryo içeriği boş olamaz")
            @Size(max = SimulationScenario.MAX_DATA, message = "Senaryo çok büyük")
            String data
    ) {
    }

    public record ScenarioView(Long id, String name, String data, Instant updatedAt) {
        static ScenarioView of(SimulationScenario s) {
            return new ScenarioView(s.getId(), s.getName(), s.getData(), s.getUpdatedAt());
        }
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ScenarioView> list() {
        return scenarios.findByOwnerOrderByUpdatedAtDesc(currentUser.getRegistered()).stream()
                .map(ScenarioView::of).toList();
    }

    @PutMapping
    public ScenarioView save(@Valid @RequestBody ScenarioRequest request) {
        AppUser owner = currentUser.getRegistered();
        String name = request.name().trim();
        Instant now = clock.instant();
        SimulationScenario scenario = scenarios.findByOwnerAndName(owner, name).orElse(null);
        if (scenario == null) {
            if (scenarios.countByOwner(owner) >= MAX_SCENARIOS) {
                throw new BadRequestException("En fazla " + MAX_SCENARIOS + " senaryo kaydedilebilir");
            }
            scenario = scenarios.save(new SimulationScenario(owner, name, request.data(), now));
        } else {
            scenario.update(request.data(), now);
        }
        return ScenarioView.of(scenario);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        SimulationScenario scenario = scenarios.findByIdAndOwner(id, currentUser.getRegistered())
                .orElseThrow(() -> new NotFoundException("Senaryo bulunamadı"));
        scenarios.delete(scenario);
    }
}
