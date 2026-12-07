package edu.ieu.gpaplanner.feedback;

import edu.ieu.gpaplanner.common.ClientIp;
import edu.ieu.gpaplanner.user.MessageResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** "Öneri / Hata bildir" formu: giriş yapmadan da gönderilebilir. */
@RestController
@RequestMapping("/api/feedback")
public class FeedbackController {

    static final String THANKS = "Teşekkürler! Mesajın bize ulaştı.";

    private final FeedbackService service;
    private final ClientIp clientIp;

    public FeedbackController(FeedbackService service, ClientIp clientIp) {
        this.service = service;
        this.clientIp = clientIp;
    }

    /** İstemcinin IP adresi yalnızca saatlik sınır için kullanılır (bkz. {@link ClientIp}); saklanmaz. */
    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public MessageResponse submit(@Valid @RequestBody FeedbackRequest request, HttpServletRequest http) {
        service.submit(request, clientIp.of(http));
        return new MessageResponse(THANKS);
    }
}
