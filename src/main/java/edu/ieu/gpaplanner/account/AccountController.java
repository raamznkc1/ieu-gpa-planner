package edu.ieu.gpaplanner.account;

import java.nio.charset.StandardCharsets;

import edu.ieu.gpaplanner.mail.EmailSender;
import edu.ieu.gpaplanner.mail.EmailTemplates;
import edu.ieu.gpaplanner.passkey.PasskeyOptions;
import edu.ieu.gpaplanner.passkey.PasskeyService;
import edu.ieu.gpaplanner.stats.StatsService;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.CurrentUser;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** KVKK: verilerimi indir ve hesabımı sil (yalnızca kayıtlı kullanıcı; misafir verisi kendiliğinden silinir). */
@RestController
@RequestMapping("/api/account")
public class AccountController {

    private final CurrentUser currentUser;
    private final AccountExportService exports;
    private final AccountReauthService reauth;
    private final AccountDeletionService deletion;
    private final PasskeyService passkeys;
    private final StatsService stats;
    private final EmailSender emailSender;
    private final EmailTemplates templates;

    AccountController(CurrentUser currentUser, AccountExportService exports, AccountReauthService reauth,
            AccountDeletionService deletion, PasskeyService passkeys, StatsService stats, EmailSender emailSender,
            EmailTemplates templates) {
        this.currentUser = currentUser;
        this.exports = exports;
        this.reauth = reauth;
        this.deletion = deletion;
        this.passkeys = passkeys;
        this.stats = stats;
        this.emailSender = emailSender;
        this.templates = templates;
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(@RequestParam(defaultValue = "tr") String lang) {
        return file(exports.json(currentUser.getRegistered(), "en".equals(lang)), MediaType.APPLICATION_JSON,
                "ieugpa-verilerim-" + stats.today() + ".json");
    }

    @GetMapping("/export.csv")
    public ResponseEntity<byte[]> exportCourses(@RequestParam(defaultValue = "tr") String lang) {
        return file(exports.csv(currentUser.getRegistered(), "en".equals(lang)), new MediaType("text", "csv", StandardCharsets.UTF_8),
                "ieugpa-derslerim-" + stats.today() + ".csv");
    }

    /** Passkey ile onay için tarayıcıya verilecek seçenekler. */
    @PostMapping("/delete/passkey-options")
    public PasskeyOptions.Request passkeyOptions() {
        return passkeys.confirmOptions(currentUser.getRegistered());
    }

    @PostMapping("/delete/code")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void sendCode() {
        reauth.sendCode(currentUser.getRegistered());
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestBody DeleteAccountRequest request) {
        AppUser user = currentUser.getRegistered();
        reauth.verify(user, request);
        deletion.delete(user.getId());
        // Silme kesinleştikten sonra; e-postada başka veri yok
        emailSender.send(templates.accountDeleted(user.getEmail()));
    }

    private static ResponseEntity<byte[]> file(byte[] body, MediaType type, String name) {
        return ResponseEntity.ok()
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(body);
    }
}
