package edu.ieu.gpaplanner.support;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import edu.ieu.gpaplanner.mail.EmailMessage;
import edu.ieu.gpaplanner.mail.EmailSender;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

/** Testlerde gerçek e-posta yerine gönderilenleri bellekte tutar (senkron). */
@Component
@Primary
public class RecordingEmailSender implements EmailSender {

    private static final Pattern CODE = Pattern.compile("\\b(\\d{6})\\b");

    private final List<EmailMessage> sent = new ArrayList<>();

    @Override
    public synchronized void send(EmailMessage message) {
        sent.add(message);
    }

    public synchronized List<EmailMessage> sentTo(String email) {
        return sent.stream().filter(m -> m.to().equalsIgnoreCase(email)).toList();
    }

    public synchronized Optional<EmailMessage> last(String email) {
        List<EmailMessage> mine = sentTo(email);
        return mine.isEmpty() ? Optional.empty() : Optional.of(mine.get(mine.size() - 1));
    }

    /** Bu adrese giden son e-postadaki 6 haneli kod. */
    public String lastCode(String email) {
        EmailMessage message = last(email).orElseThrow(() -> new AssertionError("E-posta gönderilmedi: " + email));
        Matcher m = CODE.matcher(message.text());
        if (!m.find()) {
            throw new AssertionError("E-postada kod yok: " + message.subject());
        }
        return m.group(1);
    }

    public synchronized void clear() {
        sent.clear();
    }
}
