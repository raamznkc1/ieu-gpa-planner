package edu.ieu.gpaplanner.guest;

import edu.ieu.gpaplanner.common.ClientIp;
import edu.ieu.gpaplanner.user.AuthResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Kayıt olmadan deneme: POST /api/auth/guest geçici misafir token'ı verir. */
@RestController
public class GuestController {

    private final GuestService service;
    private final ClientIp clientIp;

    public GuestController(GuestService service, ClientIp clientIp) {
        this.service = service;
        this.clientIp = clientIp;
    }

    @PostMapping("/api/auth/guest/end")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void end(@RequestBody(required = false) String token) {
        if (token != null) {
            service.requestEnd(token);
        }
    }

    @PostMapping("/api/auth/guest")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse start(HttpServletRequest http) {
        return service.start(clientIp.of(http));
    }
}
