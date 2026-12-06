package edu.ieu.gpaplanner.site;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class SpaRoutesControllerTest {

    @Autowired
    private MockMvc mvc;

    @ParameterizedTest
    @ValueSource(strings = {"/giris", "/kayit", "/donemler", "/hedef", "/simulasyon", "/mezuniyet", "/transkript", "/ayarlar", "/profil",
            "/yonetim"})
    void pageAddressesServeTheFrontendWithoutLogin(String path) throws Exception {
        mvc.perform(get(path)).andExpect(status().isOk()).andExpect(forwardedUrl("/index.html"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/donemler", "/bilinmeyen-sayfa"})
    void otherAddressesAreNotForwarded(String path) throws Exception {
        mvc.perform(get(path)).andExpect(forwardedUrl(null));
    }
}
