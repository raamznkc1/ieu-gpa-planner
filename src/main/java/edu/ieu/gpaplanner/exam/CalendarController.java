package edu.ieu.gpaplanner.exam;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Takvime aktarma: .ics indirme ve gizli anahtarlı abonelik (webcal). */
@RestController
public class CalendarController {

    /** token: abonelik açılmadıysa null. */
    public record Subscription(String token) {
    }

    private final CalendarService service;

    public CalendarController(CalendarService service) {
        this.service = service;
    }

    @GetMapping("/api/exams/calendar.ics")
    public ResponseEntity<String> download(@RequestParam(defaultValue = "false") boolean classes,
            @RequestParam(defaultValue = "tr") String lang,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate until) {
        return calendar(service.download(classes, "en".equals(lang), until),
                ContentDisposition.attachment().filename("sinav-takvimi.ics").build());
    }

    @GetMapping("/api/calendar/{token}.ics")
    public ResponseEntity<String> feed(@PathVariable String token,
            @RequestParam(defaultValue = "false") boolean classes, @RequestParam(defaultValue = "tr") String lang) {
        return calendar(service.feed(token, classes, "en".equals(lang)),
                ContentDisposition.inline().filename("sinav-takvimi.ics").build());
    }

    @GetMapping("/api/exams/subscription")
    public Subscription subscription() {
        return new Subscription(service.token());
    }

    /** Aboneliği açar ya da bağlantıyı yeniler. */
    @PostMapping("/api/exams/subscription")
    public Subscription renew() {
        return new Subscription(service.renewToken());
    }

    private static ResponseEntity<String> calendar(String body, ContentDisposition disposition) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, "text/calendar;charset=UTF-8")
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .cacheControl(CacheControl.noStore())
                .body(body);
    }
}
