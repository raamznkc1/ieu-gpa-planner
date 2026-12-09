package edu.ieu.gpaplanner.security;

import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

/** Canlı ortam ayarı: yönlendiricinin arkasında HTTP → HTTPS ve HSTS. */
@SpringBootTest(properties = {"app.require-https=true", "server.forward-headers-strategy=framework"})
@AutoConfigureMockMvc
class HttpsRedirectTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void plainHttpIsRedirectedToHttps() throws Exception {
        mockMvc.perform(get("/api/auth/me").header("X-Forwarded-Proto", "http").header("Host", "ieugpa.app"))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string("Location", startsWith("https://ieugpa.app/api/auth/me")));
    }

    @Test
    void httpsRequestIsServedWithHsts() throws Exception {
        mockMvc.perform(get("/api/auth/me").header("X-Forwarded-Proto", "https").header("Host", "ieugpa.app"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("Strict-Transport-Security", startsWith("max-age=")));
    }
}
