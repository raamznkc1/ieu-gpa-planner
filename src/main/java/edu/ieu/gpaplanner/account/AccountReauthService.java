package edu.ieu.gpaplanner.account;

import edu.ieu.gpaplanner.common.BadRequestException;
import edu.ieu.gpaplanner.mail.EmailSender;
import edu.ieu.gpaplanner.mail.EmailTemplates;
import edu.ieu.gpaplanner.passkey.PasskeyService;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.CodePurpose;
import edu.ieu.gpaplanner.user.LoginAttemptLimiter;
import edu.ieu.gpaplanner.user.OneTimeCodeService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Hesap silmeden önce yeniden kimlik doğrulama. Yanlış deneme 400'dür (401 arayüzde oturumu kapatırdı) ve
 * sayılır; bu yüzden {@link BadRequestException} işlemi geri almaz. Silme ayrı bir işlemdir.
 */
@Service
@Transactional(noRollbackFor = BadRequestException.class)
public class AccountReauthService {

    static final String FAILED = "Kimliğin doğrulanamadı. Hesabın silinmedi.";

    private final PasswordEncoder passwordEncoder;
    private final PasskeyService passkeys;
    private final OneTimeCodeService codes;
    private final LoginAttemptLimiter failures;
    private final EmailSender emailSender;
    private final EmailTemplates templates;

    AccountReauthService(PasswordEncoder passwordEncoder, PasskeyService passkeys, OneTimeCodeService codes,
            LoginAttemptLimiter failures, EmailSender emailSender, EmailTemplates templates) {
        this.passwordEncoder = passwordEncoder;
        this.passkeys = passkeys;
        this.codes = codes;
        this.failures = failures;
        this.emailSender = emailSender;
        this.templates = templates;
    }

    /** 60 saniye dolmadıysa yeni kod gitmez; öncekisi geçerlidir. */
    public void sendCode(AppUser user) {
        codes.issue(user, CodePurpose.DELETE_ACCOUNT)
                .ifPresent(code -> emailSender.send(templates.deleteCode(user.getEmail(), code)));
    }

    public void verify(AppUser user, DeleteAccountRequest request) {
        String key = "delete:" + user.getId();
        failures.checkAllowed(key);
        boolean ok;
        if (request.password() != null) {
            ok = passwordEncoder.matches(request.password(), user.getPasswordHash());
        } else if (request.credential() != null) {
            ok = passkeys.confirm(user, request.credential().toString());
        } else {
            ok = request.code() != null && codes.consume(user, CodePurpose.DELETE_ACCOUNT, request.code());
        }
        if (!ok) {
            failures.recordFailure(key);
            throw new BadRequestException(FAILED);
        }
        failures.recordSuccess(key);
    }
}
