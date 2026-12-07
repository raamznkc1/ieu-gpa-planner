package edu.ieu.gpaplanner.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.concurrent.atomic.AtomicReference;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.filter.ForwardedHeaderFilter;

class ClientIpTest {

    private static MockHttpServletRequest request(String remote, String forwardedFor) {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/feedback");
        request.setRemoteAddr(remote);
        if (forwardedFor != null) {
            request.addHeader("X-Forwarded-For", forwardedFor);
        }
        return request;
    }

    /** Canlıdaki gibi: istek Spring'in ForwardedHeaderFilter'ından geçmiş (başlıklar gizli, adres değişmiş). */
    private static HttpServletRequest throughForwardedHeaderFilter(MockHttpServletRequest raw) throws Exception {
        AtomicReference<HttpServletRequest> seen = new AtomicReference<>();
        new ForwardedHeaderFilter().doFilter(raw, new MockHttpServletResponse(),
                (req, res) -> seen.set((HttpServletRequest) req));
        return seen.get();
    }

    @Test
    void remoteUsesTheConnectionAddressAndIgnoresTheHeader() {
        ClientIp ip = new ClientIp("remote");
        assertThat(ip.of(request("10.0.0.5", "198.51.100.1, 203.0.113.9"))).isEqualTo("10.0.0.5");
        assertThat(new ClientIp("").source()).isEqualTo(ClientIp.Source.REMOTE);
    }

    @Test
    void forwardedLastUsesTheLastHeaderValue() {
        ClientIp ip = new ClientIp("forwarded-last");
        assertThat(ip.of(request("10.0.0.5", "198.51.100.1, 203.0.113.9"))).isEqualTo("203.0.113.9");
        assertThat(ip.of(request("10.0.0.5", " 203.0.113.9 "))).isEqualTo("203.0.113.9");
        assertThat(ip.of(request("10.0.0.5", "198.51.100.1, 203.0.113.9, "))).isEqualTo("203.0.113.9");
    }

    @Test
    void forwardedLastFallsBackToTheConnectionAddressWithoutTheHeader() {
        ClientIp ip = new ClientIp("FORWARDED-LAST");
        assertThat(ip.of(request("10.0.0.5", null))).isEqualTo("10.0.0.5");
        assertThat(ip.of(request("10.0.0.5", " , "))).isEqualTo("10.0.0.5");
    }

    @Test
    void readsTheRawHeaderEvenAfterSpringsForwardedHeaderFilter() throws Exception {
        HttpServletRequest wrapped = throughForwardedHeaderFilter(request("10.0.0.5", "198.51.100.1, 203.0.113.9"));
        // Spring başlığın taklit edilebilir ilk değerini kullanır ve başlığı gizler
        assertThat(wrapped.getRemoteAddr()).isEqualTo("198.51.100.1");
        assertThat(wrapped.getHeader("X-Forwarded-For")).isNull();

        assertThat(new ClientIp("forwarded-last").of(wrapped)).isEqualTo("203.0.113.9");
        assertThat(new ClientIp("remote").of(wrapped)).isEqualTo("10.0.0.5");
    }

    @Test
    void longValuesAreCut() {
        String longValue = "x".repeat(200);
        assertThat(new ClientIp("forwarded-last").of(request("10.0.0.5", longValue))).hasSize(64);
    }

    @Test
    void unknownSourceIsRejected() {
        assertThatThrownBy(() -> new ClientIp("first")).isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("CLIENT_IP_SOURCE");
    }
}
