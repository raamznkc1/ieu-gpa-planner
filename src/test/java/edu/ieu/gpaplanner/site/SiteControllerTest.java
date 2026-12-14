package edu.ieu.gpaplanner.site;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = "app.linkedin-url=https://www.linkedin.com/in/deneme-ogrenci")
@AutoConfigureMockMvc
class SiteControllerTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void siteInfoIsPublicAndReadsTheLinkedinUrlFromConfig() throws Exception {
        mvc.perform(get("/api/site"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.linkedinUrl").value("https://www.linkedin.com/in/deneme-ogrenci"))
                .andExpect(jsonPath("$.programCount").value(63))
                .andExpect(jsonPath("$.facultyCount").value(11));
    }

    @Test
    void onlyHttpsLinkedinAddressesAreAccepted() {
        assertThat(SiteController.safeLinkedinUrl("")).isNull();
        assertThat(SiteController.safeLinkedinUrl(null)).isNull();
        assertThat(SiteController.safeLinkedinUrl("  https://linkedin.com/in/x  ")).isEqualTo("https://linkedin.com/in/x");
        assertThat(SiteController.safeLinkedinUrl("http://www.linkedin.com/in/x")).isNull();
        assertThat(SiteController.safeLinkedinUrl("javascript:alert(1)")).isNull();
        assertThat(SiteController.safeLinkedinUrl("https://evil.example/linkedin.com")).isNull();
        assertThat(SiteController.safeLinkedinUrl("https://linkedin.com.evil.example/in/x")).isNull();
        assertThat(SiteController.safeLinkedinUrl("https://user@www.linkedin.com/in/x")).isNull();
        assertThat(SiteController.safeLinkedinUrl("ht tps://bozuk")).isNull();
    }
}
