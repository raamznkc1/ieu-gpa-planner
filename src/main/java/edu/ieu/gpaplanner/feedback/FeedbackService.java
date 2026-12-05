package edu.ieu.gpaplanner.feedback;

import java.time.Clock;
import java.util.Locale;

import edu.ieu.gpaplanner.mail.EmailSender;
import edu.ieu.gpaplanner.mail.EmailTemplates;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Geri bildirimleri kaydeder ve {@code app.feedback.notify-email} (FEEDBACK_NOTIFY_EMAIL) ayarlıysa o adrese
 * bildirim e-postası gönderir. Bildirim adresi hiçbir cevapta ya da sayfada gösterilmez.
 */
@Service
public class FeedbackService {

    private static final Logger log = LoggerFactory.getLogger(FeedbackService.class);

    private final FeedbackRepository feedback;
    private final FeedbackRateLimiter limiter;
    private final EmailSender emailSender;
    private final EmailTemplates templates;
    private final Clock clock;
    private final String notifyEmail;

    public FeedbackService(FeedbackRepository feedback, FeedbackRateLimiter limiter, EmailSender emailSender,
            EmailTemplates templates, Clock clock, @Value("${app.feedback.notify-email:}") String notifyEmail) {
        this.feedback = feedback;
        this.limiter = limiter;
        this.emailSender = emailSender;
        this.templates = templates;
        this.clock = clock;
        this.notifyEmail = notifyEmail == null ? "" : notifyEmail.trim();
    }

    /**
     * Botlar da sayaca girer. Bal küpü alanı doluysa hiçbir şey kaydedilmez ve e-posta gitmez, ama cevap normal
     * gönderimle aynıdır: bot, yakalandığını anlamaz.
     */
    @Transactional
    public void submit(FeedbackRequest request, String clientIp) {
        limiter.acquire(clientIp);
        if (request.website() != null && !request.website().isBlank()) {
            log.info("Bal küpü alanı dolu bir geri bildirim yok sayıldı");
            return;
        }
        String contact = request.contactEmail() == null ? null : request.contactEmail().toLowerCase(Locale.ROOT);
        Feedback saved = feedback.save(new Feedback(request.type(), request.message(), contact, clock.instant()));
        if (!notifyEmail.isEmpty()) {
            emailSender.send(templates.feedbackNotification(notifyEmail, saved.getType().label(), saved.getMessage(),
                    saved.getContactEmail(), saved.getId()));
        }
    }
}
