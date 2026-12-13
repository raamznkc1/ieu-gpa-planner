package edu.ieu.gpaplanner.push;

import java.time.Instant;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Web Push bildirimleri (/api/push). */
@RestController
@RequestMapping("/api/push")
public class PushController {

    public record Overview(String publicKey, PushPreferences.Values preferences, List<Device> devices) {
    }

    public record Device(Long id, String endpoint, String name, Instant createdAt, Instant lastSuccessAt) {

        static Device from(PushDevice d) {
            return new Device(d.getId(), d.getEndpoint(), d.getDeviceName(), d.getCreatedAt(), d.getLastSuccessAt());
        }
    }

    public record SubscribeRequest(
            @NotBlank @Size(max = PushDevice.MAX_ENDPOINT) String endpoint,
            @NotBlank @Size(max = 120) String p256dh,
            @NotBlank @Size(max = 40) String auth,
            @NotBlank @Size(max = PushDevice.MAX_NAME) String deviceName,
            @NotNull @Pattern(regexp = "tr|en") String lang) {
    }

    public record PreferencesRequest(
            @NotNull Boolean classReminder,
            @NotNull Boolean attendanceWarning,
            @NotNull Boolean examReminder,
            @NotNull Boolean gradeReminder,
            @NotNull @Min(value = 5, message = "Süre 5 ile 120 dakika arasında olmalı")
            @Max(value = 120, message = "Süre 5 ile 120 dakika arasında olmalı") Integer leadMinutes,
            @NotNull LocalTime quietStart,
            @NotNull LocalTime quietEnd) {
    }

    public record EndpointRequest(@NotBlank @Size(max = PushDevice.MAX_ENDPOINT) String endpoint) {
    }

    public record AbsenceRequest(@NotBlank @Size(max = 50) String token) {
    }

    private final PushService service;
    private final PushAbsenceService absences;

    public PushController(PushService service, PushAbsenceService absences) {
        this.absences = absences;
        this.service = service;
    }

    @GetMapping
    public Overview overview() {
        return service.overview();
    }

    @PutMapping("/preferences")
    public PushPreferences.Values preferences(@Valid @RequestBody PreferencesRequest r) {
        return service.savePreferences(new PushPreferences.Values(r.classReminder(), r.attendanceWarning(),
                r.examReminder(), r.gradeReminder(), r.leadMinutes(), r.quietStart(), r.quietEnd()));
    }

    @PostMapping("/subscriptions")
    public ResponseEntity<Void> subscribe(@Valid @RequestBody SubscribeRequest request,
            @RequestParam(defaultValue = "false") boolean refresh) {
        service.subscribe(request, refresh);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/unsubscribe")
    public ResponseEntity<Void> unsubscribe(@Valid @RequestBody EndpointRequest request) {
        service.unsubscribe(request.endpoint());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/subscriptions/{id}")
    public ResponseEntity<Void> remove(@PathVariable Long id) {
        service.remove(id);
        return ResponseEntity.noContent().build();
    }

    /** Hizmet çalışanı oturum anahtarına erişemez; bildirimdeki tek kullanımlık anahtar yeterlidir. */
    @PostMapping("/absence")
    public ResponseEntity<Void> absence(@Valid @RequestBody AbsenceRequest request) {
        absences.record(request.token());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/test")
    public Map<String, Integer> test() {
        return Map.of("sent", service.sendTest());
    }
}
