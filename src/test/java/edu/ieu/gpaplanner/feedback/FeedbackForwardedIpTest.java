package edu.ieu.gpaplanner.feedback;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

/** Canlıdaki (Heroku) ayarlarla: saatlik sınır X-Forwarded-For'un son değerine göre işler. */
@SpringBootTest(properties = {
        "app.client-ip-source=forwarded-last",
        "server.forward-headers-strategy=framework",
})
@AutoConfigureMockMvc
class FeedbackForwardedIpTest {

    private static final String BODY = "{\"type\": \"OTHER\", \"message\": \"Merhaba\"}";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    @BeforeEach
    void setUp() {
        TestAuth.cleanDatabase(context);
    }

    /** Yönlendirici hep aynı adresten bağlanır; istemcinin adresini başlığın sonuna ekler. */
    private ResultActions send(String forwardedFor) throws Exception {
        return mvc.perform(post("/api/feedback").contentType(MediaType.APPLICATION_JSON).content(BODY)
                .header("X-Forwarded-For", forwardedFor)
                .with(request -> {
                    request.setRemoteAddr("10.1.2.3");
                    return request;
                }));
    }

    @Test
    void spoofedFirstValuesDoNotBypassTheLimit() throws Exception {
        for (int i = 0; i < 5; i++) {
            send("198.51.100." + i + ", 203.0.113.7").andExpect(status().isAccepted());
        }
        send("198.51.100.99, 203.0.113.7").andExpect(status().isTooManyRequests());
        send("203.0.113.7").andExpect(status().isTooManyRequests());
    }

    @Test
    void differentClientsBehindTheSameRouterHaveSeparateLimits() throws Exception {
        for (int i = 0; i < 5; i++) {
            send("203.0.113.7").andExpect(status().isAccepted());
        }
        send("203.0.113.7").andExpect(status().isTooManyRequests());
        send("203.0.113.8").andExpect(status().isAccepted());
    }
}
