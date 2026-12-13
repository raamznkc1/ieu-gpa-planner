package edu.ieu.gpaplanner.push;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Base64;

import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Testlerde geçerli görünümlü bir tarayıcı aboneliği. */
final class PushTestData {

    static final String ENDPOINT = "https://fcm.googleapis.com/fcm/send/cihaz-1";

    private PushTestData() {
    }

    static String subscription(String endpoint) {
        String p256dh = Base64.getUrlEncoder().withoutPadding().encodeToString(new byte[65]);
        String auth = Base64.getUrlEncoder().withoutPadding().encodeToString(new byte[16]);
        return "{\"endpoint\": \"%s\", \"p256dh\": \"%s\", \"auth\": \"%s\", \"deviceName\": \"Telefon\", \"lang\": \"tr\"}"
                .formatted(endpoint, p256dh, auth);
    }

    static void subscribe(MockMvc mvc, String endpoint) throws Exception {
        mvc.perform(post("/api/push/subscriptions").contentType(MediaType.APPLICATION_JSON)
                .content(subscription(endpoint))).andExpect(status().isNoContent());
    }
}
