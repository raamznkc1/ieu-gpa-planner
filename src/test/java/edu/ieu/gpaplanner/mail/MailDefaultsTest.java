package edu.ieu.gpaplanner.mail;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class MailDefaultsTest {

    @Value("${app.mail.from}")
    private String from;

    @Test
    void defaultSenderNameKeepsTurkishLetters() {
        assertThat(from).startsWith("GNO Planlayıcı <");
    }
}
