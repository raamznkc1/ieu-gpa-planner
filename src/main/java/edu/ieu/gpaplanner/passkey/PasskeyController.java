package edu.ieu.gpaplanner.passkey;

import java.util.List;

import edu.ieu.gpaplanner.common.ClientIp;
import edu.ieu.gpaplanner.user.AuthResponse;
import edu.ieu.gpaplanner.user.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Passkey ile giriş (herkese açık) ve passkey ekleme/yönetme (giriş yapmış, misafir olmayan kullanıcı). */
@RestController
@RequestMapping("/api/auth")
public class PasskeyController {

    private final PasskeyService service;
    private final CurrentUser currentUser;

    private final ClientIp clientIp;

    public PasskeyController(PasskeyService service, CurrentUser currentUser, ClientIp clientIp) {
        this.clientIp = clientIp;
        this.service = service;
        this.currentUser = currentUser;
    }

    @PostMapping("/passkey/login/options")
    public PasskeyOptions.Request loginOptions(HttpServletRequest http) {
        return service.loginOptions(clientIp.of(http));
    }

    @PostMapping("/passkey/login/verify")
    public AuthResponse login(@Valid @RequestBody PasskeyLoginRequest request, HttpServletRequest http) {
        return service.login(request.credential().toString(), Boolean.TRUE.equals(request.rememberMe()),
                clientIp.of(http));
    }

    @PostMapping("/passkey/register/options")
    public PasskeyOptions.Creation registrationOptions() {
        return service.registrationOptions(currentUser.getRegistered());
    }

    @PostMapping("/passkey/register/verify")
    @ResponseStatus(HttpStatus.CREATED)
    public PasskeyResponse register(@Valid @RequestBody PasskeyRegistrationRequest request) {
        return service.register(currentUser.getRegistered(), request.credential().toString(), request.name());
    }

    @GetMapping("/passkeys")
    public List<PasskeyResponse> list() {
        return service.list(currentUser.getRegistered());
    }

    @PatchMapping("/passkeys/{id}")
    public PasskeyResponse rename(@PathVariable Long id, @Valid @RequestBody PasskeyRenameRequest request) {
        return service.rename(currentUser.getRegistered(), id, request.name());
    }

    @DeleteMapping("/passkeys/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(currentUser.getRegistered(), id);
    }
}
