package edu.ieu.gpaplanner.feedback;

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

    public FeedbackController(FeedbackService service) {
        this.service = service;
    }

    /**
     * İstemcinin IP adresi sınır için kullanılır. Canlı ortamda ({@code server.forward-headers-strategy=framework})
     * bu adres, önündeki yönlendiricinin eklediği {@code X-Forwarded-For} başlığından gelir.
     */
    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public MessageResponse submit(@Valid @RequestBody FeedbackRequest request, HttpServletRequest http) {
        service.submit(request, http.getRemoteAddr());
        return new MessageResponse(THANKS);
    }
}
