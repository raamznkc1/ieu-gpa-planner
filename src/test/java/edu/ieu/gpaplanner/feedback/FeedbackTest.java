package edu.ieu.gpaplanner.feedback;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import edu.ieu.gpaplanner.mail.EmailMessage;
import edu.ieu.gpaplanner.mail.EmailTemplates;
import edu.ieu.gpaplanner.support.MutableClock;
import edu.ieu.gpaplanner.support.RecordingEmailSender;
import edu.ieu.gpaplanner.support.TestAuth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest(properties = "app.feedback.notify-email=sahip@ornek.test")
@AutoConfigureMockMvc
class FeedbackTest {

    private static final String OWNER = "sahip@ornek.test";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private FeedbackRepository feedback;

    @Autowired
    private RecordingEmailSender mail;

    @Autowired
    private MutableClock clock;

    @BeforeEach
    void setUp() {
        TestAuth.cleanDatabase(context);
    }

    private ResultActions send(String ip, String json) throws Exception {
        return mvc.perform(post("/api/feedback").contentType(MediaType.APPLICATION_JSON).content(json)
                .with(request -> {
                    request.setRemoteAddr(ip);
                    return request;
                }));
    }

    private ResultActions send(String json) throws Exception {
        return send("203.0.113.7", json);
    }

    private static String body(String type, String message, String contact) {
        return "{\"type\": %s, \"message\": %s, \"contactEmail\": %s}".formatted(
                type == null ? "null" : "\"" + type + "\"",
                message == null ? "null" : "\"" + message + "\"",
                contact == null ? "null" : "\"" + contact + "\"");
    }

    @Test
    void anyoneCanSendFeedbackWithoutLoggingIn() throws Exception {
        Instant before = clock.instant();
        send(body("BUG", "  Dönem ekleme düğmesi çalışmıyor  ", " Ayse@Std.ieu.edu.tr "))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.message").value("Teşekkürler! Mesajın bize ulaştı."));

        List<Feedback> all = feedback.findAll();
        assertThat(all).singleElement().satisfies(f -> {
            assertThat(f.getType()).isEqualTo(FeedbackType.BUG);
            assertThat(f.getMessage()).isEqualTo("Dönem ekleme düğmesi çalışmıyor");
            assertThat(f.getContactEmail()).isEqualTo("ayse@std.ieu.edu.tr");
            assertThat(f.getCreatedAt()).isBetween(before.minusMillis(1), clock.instant());
        });
    }

    @Test
    void contactEmailIsOptional() throws Exception {
        send(body("SUGGESTION", "Karanlık mod çok güzel", null)).andExpect(status().isAccepted());
        send("{\"type\": \"OTHER\", \"message\": \"Merhaba\", \"contactEmail\": \"  \"}").andExpect(status().isAccepted());
        assertThat(feedback.findAll()).extracting(Feedback::getContactEmail).containsOnlyNulls();
    }

    @Test
    void ownerIsNotifiedByEmailAndTheMessageIsEscaped() throws Exception {
        send(body("BUG", "<script>alert(1)</script>", "ayse@std.ieu.edu.tr")).andExpect(status().isAccepted());
        Long id = feedback.findAll().get(0).getId();

        EmailMessage sent = mail.last(OWNER).orElseThrow();
        assertThat(sent.subject()).isEqualTo("Yeni geri bildirim: Hata (#" + id + ")");
        assertThat(sent.html())
                .contains("&lt;script&gt;alert(1)&lt;/script&gt;")
                .doesNotContain("<script>")
                .contains("ayse@std.ieu.edu.tr")
                .contains("http://localhost:8080/?yonetim=1");
        assertThat(sent.text()).contains("Tür: Hata").contains("<script>alert(1)</script>");
    }

    @Test
    void notifyAddressIsNeverShownToVisitors() throws Exception {
        String response = send(body("OTHER", "Selam", null)).andReturn().getResponse().getContentAsString();
        String site = mvc.perform(get("/api/site")).andReturn().getResponse().getContentAsString();
        assertThat(response + site).doesNotContain(OWNER);
    }

    @Test
    void honeypotSubmissionsLookAcceptedButAreDropped() throws Exception {
        send("{\"type\": \"OTHER\", \"message\": \"Ucuz ilaç\", \"website\": \"http://spam.example\"}")
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.message").value("Teşekkürler! Mesajın bize ulaştı."));
        assertThat(feedback.count()).isZero();
        assertThat(mail.sentTo(OWNER)).isEmpty();
    }

    @Test
    void fivePerHourPerIp() throws Exception {
        for (int i = 0; i < 5; i++) {
            send(body("OTHER", "Mesaj " + i, null)).andExpect(status().isAccepted());
        }
        send(body("OTHER", "Altıncı", null))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", matchesPattern("3[56]\\d\\d")))
                .andExpect(jsonPath("$.detail").value("Çok fazla mesaj gönderdin. 60 dakika sonra tekrar dene."));
        // Bal küpüne takılan botlar da sınıra takılır
        send("{\"type\": \"OTHER\", \"message\": \"x\", \"website\": \"y\"}").andExpect(status().isTooManyRequests());

        // Başka IP etkilenmez
        send("198.51.100.20", body("OTHER", "Başka biri", null)).andExpect(status().isAccepted());

        clock.advance(Duration.ofMinutes(59));
        send(body("OTHER", "Hâlâ erken", null)).andExpect(status().isTooManyRequests());
        clock.advance(Duration.ofMinutes(1));
        send(body("OTHER", "Bir saat geçti", null)).andExpect(status().isAccepted());
        assertThat(feedback.count()).isEqualTo(7);
    }

    @Test
    void validation() throws Exception {
        send(body(null, "Mesaj", null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.type").value("Tür seçin"));
        send(body("OTHER", "   ", null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.message").value("Mesaj boş olamaz"));
        send(body("OTHER", "a".repeat(2001), null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.message").value("Mesaj en fazla 2000 karakter olabilir"));
        send(body("OTHER", "Mesaj", "e-posta-degil")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.contactEmail").value("Geçerli bir e-posta girin"));
        send(body("SPAM", "Mesaj", null)).andExpect(status().isBadRequest());
        assertThat(feedback.count()).isZero();

        send(body("OTHER", "a".repeat(2000), null)).andExpect(status().isAccepted());
        assertThat(feedback.findAll().get(0).getMessage()).hasSize(2000);
    }

    @Test
    void withoutNotifyAddressNothingIsEmailed() {
        RecordingEmailSender recorder = new RecordingEmailSender();
        FeedbackService service = new FeedbackService(feedback, new FeedbackRateLimiter(clock), recorder,
                new EmailTemplates("http://localhost:8080"), clock, " ");
        service.submit(new FeedbackRequest(FeedbackType.SUGGESTION, "Öneri", null, null), "192.0.2.1");
        assertThat(feedback.count()).isEqualTo(1);
        assertThat(recorder.sentTo(OWNER)).isEmpty();
    }
}
