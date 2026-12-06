package edu.ieu.gpaplanner.user;

import edu.ieu.gpaplanner.security.AdminAccess;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Kayıt, e-posta doğrulama, şifre sıfırlama, giriş, şifre değiştirme, her yerden çıkış, "ben kimim" ve profil.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final CurrentUser currentUser;
    private final AdminAccess admins;

    public AuthController(AuthService authService, CurrentUser currentUser, AdminAccess admins) {
        this.authService = authService;
        this.currentUser = currentUser;
        this.admins = admins;
    }

    /** Her durumda 202: e-postanın kayıtlı olup olmadığı cevaptan anlaşılmaz. */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public MessageResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/verify")
    public AuthResponse verify(@Valid @RequestBody VerifyRequest request) {
        return authService.verifyEmail(request);
    }

    @PostMapping("/resend-code")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public MessageResponse resendCode(@Valid @RequestBody EmailRequest request) {
        return authService.resendVerificationCode(request);
    }

    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public MessageResponse forgotPassword(@Valid @RequestBody EmailRequest request) {
        return authService.forgotPassword(request);
    }

    @PostMapping("/reset-password")
    public AuthResponse resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return authService.resetPassword(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody AuthRequest request) {
        return authService.login(request);
    }

    @PostMapping("/change-password")
    public AuthResponse changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        return authService.changePassword(currentUser.get().getId(), request);
    }

    /** Bütün cihazlardaki oturumları (bu dahil) kapatır. */
    @PostMapping("/logout-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logoutAll() {
        authService.logoutEverywhere(currentUser.get().getId());
    }

    @GetMapping("/me")
    public MeResponse me() {
        return toMe(currentUser.get());
    }

    @PutMapping("/profile")
    public MeResponse updateProfile(@Valid @RequestBody ProfileRequest request) {
        return toMe(authService.updateProfile(currentUser.get().getId(), request));
    }

    /** admin: arayüz yönetici sayfasının bağlantısını yalnızca yöneticilere gösterir. */
    private MeResponse toMe(AppUser user) {
        return new MeResponse(user.getId(), user.getEmail(), user.getDisplayName(), admins.isAdmin(user));
    }
}
