package edu.ieu.gpaplanner.passkey;

import edu.ieu.gpaplanner.user.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Passkey ekleme (giriş yapmış, misafir olmayan kullanıcı). */
@RestController
@RequestMapping("/api/auth")
public class PasskeyController {

    private final PasskeyService service;
    private final CurrentUser currentUser;

    public PasskeyController(PasskeyService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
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
}
