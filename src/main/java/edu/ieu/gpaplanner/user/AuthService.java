package edu.ieu.gpaplanner.user;

import java.time.Clock;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import edu.ieu.gpaplanner.common.BadRequestException;
import edu.ieu.gpaplanner.common.UnauthorizedException;
import edu.ieu.gpaplanner.mail.EmailSender;
import edu.ieu.gpaplanner.mail.EmailTemplates;
import edu.ieu.gpaplanner.security.JwtService;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.stats.StatsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Kayıt, e-posta doğrulama, şifre sıfırlama/değiştirme ve giriş.
 *
 * <p>Bilgi sızdırmama: kayıt ve "kodu tekrar gönder" her durumda aynı cevabı verir; hangi e-postanın kayıtlı
 * olduğu cevaptan ya da cevap süresinden anlaşılmaz (her dalda şifre özeti hesaplanır, e-postalar arka planda
 * gönderilir). Giriş hatası her zaman "E-posta veya şifre hatalı"dır.
 *
 * <p>Hatalı kod denemesi sayılsın diye {@link BadRequestException} transaction'ı geri almaz.
 */
@Service
@Transactional(noRollbackFor = BadRequestException.class)
public class AuthService {

    static final String REGISTERED_MESSAGE =
            "Doğrulama kodunu e-postana gönderdik. Kod " + EmailTemplates.CODE_MINUTES + " dakika geçerli.";
    static final String RESENT_MESSAGE =
            "Hesabın doğrulanmayı bekliyorsa e-postana yeni bir kod gönderdik.";
    static final String RESET_SENT_MESSAGE =
            "Bu e-posta kayıtlıysa şifre sıfırlama kodu gönderildi. Gelen kutunu (ve gereksiz klasörünü) kontrol et.";
    static final String WRONG_CURRENT_PASSWORD_MESSAGE = "Mevcut şifre hatalı";
    static final String INVALID_CODE_MESSAGE =
            "Kod hatalı ya da süresi dolmuş. Tekrar dene ya da yeni kod iste.";

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final OneTimeCodeService codes;
    private final EmailSender emailSender;
    private final EmailTemplates templates;
    private final Clock clock;
    private final LoginAttemptLimiter loginLimiter;
    /** Olmayan e-postayla girişte de şifre kontrolü yapılsın diye (süre farkından e-posta tahmin edilemesin). */
    private final StatsService stats;
    private final ApplicationEventPublisher events;
    private final String dummyHash;
    /** "Zaten hesabın var" e-postası da en fazla 60 saniyede bir gitsin (e-posta bombardımanına karşı). */
    private final Map<String, Instant> lastExistsNotice = new ConcurrentHashMap<>();

    public AuthService(AppUserRepository users, PasswordEncoder passwordEncoder, JwtService jwtService,
            OneTimeCodeService codes, EmailSender emailSender, EmailTemplates templates, Clock clock,
            LoginAttemptLimiter loginLimiter, StatsService stats, ApplicationEventPublisher events) {
        this.events = events;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.codes = codes;
        this.emailSender = emailSender;
        this.templates = templates;
        this.clock = clock;
        this.loginLimiter = loginLimiter;
        this.stats = stats;
        this.dummyHash = passwordEncoder.encode("dummy-password-for-timing");
    }

    /**
     * Yeni hesap doğrulanmamış olarak oluşur ve e-postaya kod gider. E-posta zaten kayıtlıysa:
     * doğrulanmış hesapta sahibine "zaten hesabın var" e-postası gider; doğrulanmamış hesapta şifre
     * <b>değişmez</b>, yalnızca yeni kod gönderilir (60 saniye kuralıyla).
     */
    public MessageResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        // Her dalda aynı maliyet: yeni hesapta kullanılır, diğerlerinde atılır
        String passwordHash = passwordEncoder.encode(request.password());
        AppUser existing = users.findByEmail(email).orElse(null);
        if (existing == null) {
            AppUser user = users.save(new AppUser(email, passwordHash));
            sendVerificationCode(user);
        } else if (existing.isEmailVerified()) {
            sendAccountExistsNotice(existing);
            spendHashTime();
        } else if (!sendVerificationCode(existing)) {
            spendHashTime();
        }
        return new MessageResponse(REGISTERED_MESSAGE);
    }

    /**
     * Kod doğruysa hesap açılır ve şifresi istekteki şifre olur (oturum sürümü artar). Böylece e-postayı başkası
     * önceden kendi şifresiyle kaydettiyse, o şifre kodu bilen e-posta sahibinin şifresiyle değişir.
     */
    public AuthResponse verifyEmail(VerifyRequest request) {
        AppUser user = users.findByEmail(normalizeEmail(request.email())).orElse(null);
        if (user == null || user.isEmailVerified()) {
            passwordEncoder.matches(request.code(), dummyHash);
            throw new BadRequestException(INVALID_CODE_MESSAGE);
        }
        if (!codes.consume(user, CodePurpose.VERIFY_EMAIL, request.code())) {
            throw new BadRequestException(INVALID_CODE_MESSAGE);
        }
        user.changePassword(passwordEncoder.encode(request.password()));
        user.markEmailVerified(clock.instant());
        // Hesap başına bir kez: doğrulanmış hesap yeniden doğrulanamaz
        stats.record(StatMetric.SIGNUP, null);
        return new AuthResponse(jwtService.issue(user, !Boolean.FALSE.equals(request.rememberMe())), user.getEmail());
    }

    public MessageResponse resendVerificationCode(EmailRequest request) {
        AppUser user = users.findByEmail(normalizeEmail(request.email()))
                .filter(u -> !u.isEmailVerified())
                .orElse(null);
        if (user == null || !sendVerificationCode(user)) {
            spendHashTime();
        }
        return new MessageResponse(RESENT_MESSAGE);
    }

    /** E-posta kayıtlıysa sıfırlama kodu gider; cevap her durumda aynıdır. */
    public MessageResponse forgotPassword(EmailRequest request) {
        AppUser user = users.findByEmail(normalizeEmail(request.email())).orElse(null);
        boolean sent = user != null && codes.issue(user, CodePurpose.RESET_PASSWORD)
                .map(code -> {
                    emailSender.send(templates.passwordReset(user.getEmail(), code));
                    return true;
                })
                .orElse(false);
        if (!sent) {
            spendHashTime();
        }
        return new MessageResponse(RESET_SENT_MESSAGE);
    }

    /**
     * Koddaki e-postanın sahibi yeni şifre belirler. Açık oturumların hepsi kapanır; kod e-posta sahipliğini
     * kanıtladığı için doğrulanmamış hesap da doğrulanmış olur. Yeni oturumun token'ı döner.
     */
    public AuthResponse resetPassword(ResetPasswordRequest request) {
        AppUser user = users.findByEmail(normalizeEmail(request.email())).orElse(null);
        if (user == null) {
            passwordEncoder.matches(request.code(), dummyHash);
            throw new BadRequestException(INVALID_CODE_MESSAGE);
        }
        if (!codes.consume(user, CodePurpose.RESET_PASSWORD, request.code())) {
            throw new BadRequestException(INVALID_CODE_MESSAGE);
        }
        user.changePassword(passwordEncoder.encode(request.newPassword()));
        user.markEmailVerified(clock.instant());
        events.publishEvent(new SessionsRevoked(user.getId()));
        // E-posta sahipliği kanıtlandı: hatalı giriş sayacı da sıfırlanır
        loginLimiter.recordSuccess(user.getEmail());
        return new AuthResponse(jwtService.issue(user, !Boolean.FALSE.equals(request.rememberMe())), user.getEmail());
    }

    /**
     * Mevcut şifre doğruysa şifreyi değiştirir; diğer cihazlardaki oturumlar kapanır, bu cihaz için yeni token döner.
     * Yanlış mevcut şifre 400'dür (401 arayüzde oturumu kapatırdı).
     */
    public AuthResponse changePassword(Long userId, ChangePasswordRequest request) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Oturum geçersiz, lütfen tekrar giriş yapın"));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException(WRONG_CURRENT_PASSWORD_MESSAGE);
        }
        user.changePassword(passwordEncoder.encode(request.newPassword()));
        return new AuthResponse(jwtService.issue(user, Boolean.TRUE.equals(request.rememberMe())), user.getEmail());
    }

    /** Bu cihaz dahil bütün oturumları kapatır. */
    public void logoutEverywhere(Long userId) {
        users.findById(userId).ifPresent(AppUser::invalidateSessions);
        events.publishEvent(new SessionsRevoked(userId));
    }

    @Transactional
    public AppUser updateTarget(Long userId, TargetRequest request) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Oturum geçersiz, lütfen tekrar giriş yapın"));
        user.setTargetGpa(request.targetGpa());
        return user;
    }

    @Transactional
    public void markTourSeen(Long userId) {
        users.findById(userId).ifPresent(AppUser::markTourSeen);
    }

    @Transactional
    public AppUser updateProfile(Long userId, ProfileRequest request) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Oturum geçersiz, lütfen tekrar giriş yapın"));
        user.setDisplayName(request.displayName());
        return user;
    }

    /** 15 dakikada 5 hatalı denemeden sonra geçici olarak kapanır ({@link LoginAttemptLimiter}). */
    @Transactional(readOnly = true)
    public AuthResponse login(AuthRequest request) {
        String email = normalizeEmail(request.email());
        loginLimiter.checkAllowed(email);
        AppUser user = users.findByEmail(email).orElse(null);
        String hash = user == null ? dummyHash : user.getPasswordHash();
        if (!passwordEncoder.matches(request.password(), hash) || user == null) {
            loginLimiter.recordFailure(email);
            throw new UnauthorizedException("E-posta veya şifre hatalı");
        }
        loginLimiter.recordSuccess(email);
        // Yalnızca şifreyi bilen, hesabın doğrulanmadığını öğrenir
        if (!user.isEmailVerified()) {
            throw new EmailNotVerifiedException();
        }
        return new AuthResponse(jwtService.issue(user, Boolean.TRUE.equals(request.rememberMe())), user.getEmail());
    }

    /** Kod gönderildiyse true; 60 saniye dolmadıysa false. */
    private boolean sendVerificationCode(AppUser user) {
        return codes.issue(user, CodePurpose.VERIFY_EMAIL)
                .map(code -> {
                    emailSender.send(templates.verification(user.getEmail(), code));
                    return true;
                })
                .orElse(false);
    }

    /** Kod üretilmeyen dalda da bir BCrypt özeti kadar zaman harcanır (süreden bilgi sızmasın). */
    private void spendHashTime() {
        passwordEncoder.encode("dummy-code-for-timing");
    }

    private void sendAccountExistsNotice(AppUser user) {
        Instant now = clock.instant();
        Instant last = lastExistsNotice.get(user.getEmail());
        if (last != null && now.isBefore(last.plus(OneTimeCodeService.RESEND_COOLDOWN))) {
            return;
        }
        lastExistsNotice.put(user.getEmail(), now);
        emailSender.send(templates.accountExists(user.getEmail()));
    }

    static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
