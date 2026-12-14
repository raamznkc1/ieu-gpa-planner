package edu.ieu.gpaplanner.account;

import java.nio.charset.StandardCharsets;

import edu.ieu.gpaplanner.stats.StatsService;
import edu.ieu.gpaplanner.user.CurrentUser;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** KVKK: verilerimi indir (yalnızca kayıtlı kullanıcı). */
@RestController
@RequestMapping("/api/account")
public class AccountController {

    private final CurrentUser currentUser;
    private final AccountExportService exports;
    private final StatsService stats;

    AccountController(CurrentUser currentUser, AccountExportService exports, StatsService stats) {
        this.currentUser = currentUser;
        this.exports = exports;
        this.stats = stats;
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export() {
        return file(exports.json(currentUser.getRegistered()), MediaType.APPLICATION_JSON,
                "ieugpa-verilerim-" + stats.today() + ".json");
    }

    @GetMapping("/export.csv")
    public ResponseEntity<byte[]> exportCourses() {
        return file(exports.csv(currentUser.getRegistered()), new MediaType("text", "csv", StandardCharsets.UTF_8),
                "ieugpa-derslerim-" + stats.today() + ".csv");
    }

    private static ResponseEntity<byte[]> file(byte[] body, MediaType type, String name) {
        return ResponseEntity.ok()
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(body);
    }
}
