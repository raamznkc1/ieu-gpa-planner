package edu.ieu.gpaplanner.support;

import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import edu.ieu.gpaplanner.push.PushDevice;
import edu.ieu.gpaplanner.push.PushSender;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

/** Testlerde gönderilen bildirimleri toplar; istenen adresler için hata sonucu döndürür. */
@Component
@Primary
public class RecordingPushSender implements PushSender {

    public record Sent(String endpoint, String payload) {
    }

    private final List<Sent> sent = new ArrayList<>();
    private final Map<String, Result> results = new HashMap<>();

    public void answer(String endpoint, Result result) {
        results.put(endpoint, result);
    }

    public List<Sent> sent() {
        return List.copyOf(sent);
    }

    public void clear() {
        sent.clear();
        results.clear();
    }

    @Override
    public String publicKey() {
        return "test-public-key";
    }

    @Override
    public synchronized Result send(PushDevice device, String payload, Duration ttl) {
        Result result = results.getOrDefault(device.getEndpoint(), Result.SENT);
        if (result == Result.SENT) {
            sent.add(new Sent(device.getEndpoint(), payload));
        }
        return result;
    }
}
