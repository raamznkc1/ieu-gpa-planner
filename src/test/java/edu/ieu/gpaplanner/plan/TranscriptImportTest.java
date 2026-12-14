package edu.ieu.gpaplanner.plan;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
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

/**
 * Transkript içe aktarma. Ders listesi, arayüzün uydurma örnek PDF'ten çıkardığı listedir
 * ({@code frontend/src/transcript/__fixtures__/ornek-transkript-import.json}).
 */
@SpringBootTest
@AutoConfigureMockMvc
class TranscriptImportTest {

    @Autowired
    private CourseNameFixer nameFixer;

    @Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbc;

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    private MockMvc mvc;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        mvc = TestAuth.asUser(context, TestAuth.register(context, anonymous, "ogrenci@std.ieu.edu.tr"));
    }

    private void choosePlan() throws Exception {
        mvc.perform(put("/api/plan").contentType(MediaType.APPLICATION_JSON)
                .content("{\"department\": \"ce\", \"curriculum\": \"2020\"}")).andExpect(status().isOk());
    }

    /** Arayüzün uydurma örnek PDF'ten çıkardığı ders listesi (arayüz testi bu dosyayı PDF'le karşılaştırır). */
    private static final Path SAMPLE = Path.of("frontend/src/transcript/__fixtures__/ornek-transkript-import.json");

    private static String sample() throws IOException {
        return Files.readString(SAMPLE, StandardCharsets.UTF_8);
    }

    private ResultActions preview(String json) throws Exception {
        return mvc.perform(post("/api/plan/import/preview").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions apply(String json) throws Exception {
        return mvc.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private static String courses(String... rows) {
        return "{\"courses\": [" + String.join(",", rows) + "]}";
    }

    private static String row(int semester, String code, int ects, String grade) {
        return "{\"semester\": %d, \"courseCode\": \"%s\", \"courseName\": \"Ders %s\", \"ects\": %d, \"grade\": %s}"
                .formatted(semester, code, code, ects, grade == null ? "null" : "\"" + grade + "\"");
    }

    private String planJson() throws Exception {
        return mvc.perform(get("/api/plan")).andReturn().getResponse().getContentAsString();
    }

    /** Önizlemede verilen kodun yerleşim(ler)i. */
    private static List<Map<String, Object>> placements(String body, String code) {
        return JsonPath.read(body, "$.placements[?(@.courseCode == '%s')]".formatted(code));
    }

    /** Plandaki, verilen kodlu satırlar. */
    private static List<Map<String, Object>> rows(String plan, String code) {
        return JsonPath.read(plan, "$.courses[?(@.courseCode == '%s')]".formatted(code));
    }

    @Test
    void previewPlacesEveryCourseOfTheSampleTranscript() throws Exception {
        choosePlan();
        String body = preview(sample()).andExpect(status().isOk())
                .andExpect(jsonPath("$.placements.length()").value(32))
                .andExpect(jsonPath("$.overwriteCount").value(0))
                .andExpect(jsonPath("$.warnings.length()").value(0))
                // Transkriptteki GNO 3,01
                .andExpect(jsonPath("$.projectedGpa").value(3.01))
                .andReturn().getResponse().getContentAsString();

        // Zorunlu ders kendi satırına; müfredattakinden farklı dönemde alındıysa taşınır
        assertThat(placements(body, "MATH 153")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("kind", "COMPULSORY").containsEntry("slotCode", "MATH 153")
                        .containsEntry("semester", 1).containsEntry("fromSemester", null));
        assertThat(placements(body, "TURK 100")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("semester", 2).containsEntry("fromSemester", 4));

        // Y. Ders Kod: SE 216, CE 216'nın yerine geçer
        assertThat(placements(body, "CE 216")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("kind", "COMPULSORY").containsEntry("grade", "CB")
                        .containsEntry("sourceCode", "SE 216"));

        // Havuzlar: seçmeli ve GEC
        assertThat(placements(body, "CE 345")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("kind", "POOL").containsEntry("poolName", "Elective Courses")
                        .containsEntry("semester", 4).containsEntry("fromSemester", 7));
        assertThat(placements(body, "GEEC 201")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("kind", "POOL").containsEntry("slotCode", "POOL 003"));

        // Müfredat dışı ders ekstra
        assertThat(placements(body, "PSYC 110")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("kind", "EXTRA").containsEntry("slotCode", null));

        // FF → yaz okulunda tekrar: ilk alınış zorunlu satırda, tekrar ekstra satırda
        assertThat(placements(body, "SE 115")).extracting(p -> p.get("kind"), p -> p.get("semester"), p -> p.get("grade"))
                .containsExactly(org.assertj.core.groups.Tuple.tuple("COMPULSORY", 1, "FF"),
                        org.assertj.core.groups.Tuple.tuple("RETAKE", 2, "CC"));

        // Notsuz dersler "Alıyorum"
        assertThat(placements(body, "CE 315")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("status", "IN_PROGRESS").containsEntry("grade", null));
    }

    @Test
    void languageCoursesGoToTheSflRowOfTheirLevel() throws Exception {
        choosePlan();
        String body = preview(sample()).andReturn().getResponse().getContentAsString();
        Map<String, String> expected = Map.of("GER 101", "SFL 1013", "GER 102", "SFL 1024", "GER 201", "SFL 201",
                "GER 202", "SFL 202");
        expected.forEach((code, slot) -> assertThat(placements(body, code)).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("kind", "LANGUAGE").containsEntry("slotCode", slot)));

        apply(sample()).andExpect(status().isOk());
        String plan = planJson();
        // Satırın kodu ve adı gerçek dersle değişir; artık SFL kodlu satır kalmaz
        assertThat(rows(plan, "GER 202")).singleElement()
                .satisfies(r -> assertThat(r).containsEntry("slotCode", "SFL 202").containsEntry("courseName", "Almanca IV")
                        .containsEntry("grade", "AA").containsEntry("semester", 4));
        assertThat(rows(plan, "SFL 201")).isEmpty();
    }

    @Test
    void curriculumCoursesTakeTheCurriculumName() throws Exception {
        choosePlan();
        // MATH 153 başka dönemde tekrar (ekstra satır), XYZ 999 müfredatta yok
        apply(courses(row(1, "MATH 153", 7, "FF"), row(2, "MATH 153", 7, "CC"), row(1, "XYZ 999", 5, "AA")))
                .andExpect(status().isOk());

        String plan = planJson();
        assertThat(rows(plan, "MATH 153")).hasSize(2)
                .allSatisfy(r -> assertThat(r.get("courseName")).isNotEqualTo("Ders MATH 153"));
        assertThat(rows(plan, "XYZ 999")).singleElement()
                .satisfies(r -> assertThat(r).containsEntry("courseName", "Ders XYZ 999"));
    }

    @Test
    void storedTranscriptNamesAreReplacedAtStartup() throws Exception {
        choosePlan();
        String official = (String) rows(planJson(), "MATH 153").getFirst().get("courseName");
        jdbc.update("update plan_courses set course_name = 'Matematik I' where course_code = 'MATH 153'");

        nameFixer.fix();

        assertThat(rows(planJson(), "MATH 153")).singleElement()
                .satisfies(r -> assertThat(r).containsEntry("courseName", official));
    }

    @Test
    void secondLanguageCourseOfTheSameLevelBecomesExtra() throws Exception {
        choosePlan();
        String body = preview(courses(row(3, "GER 201", 4, "BB"), row(3, "SPN 201", 4, "AA"), row(1, "CE 201", 5, "AA")))
                .andReturn().getResponse().getContentAsString();
        assertThat(placements(body, "GER 201")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("kind", "LANGUAGE").containsEntry("slotCode", "SFL 201"));
        assertThat(placements(body, "SPN 201")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("kind", "EXTRA"));
        // Ön eki müfredatta geçen ders (CE) dil sayılmaz
        assertThat(placements(body, "CE 201")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("kind", "EXTRA"));
    }

    @Test
    void languageRowAlreadyFilledWithAnotherLanguageMakesTheCourseExtra() throws Exception {
        choosePlan();
        apply(courses(row(1, "FR 101", 3, "AA"))).andExpect(status().isOk());
        String body = preview(courses(row(1, "GER 101", 3, "BB"))).andReturn().getResponse().getContentAsString();
        assertThat(placements(body, "GER 101")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("kind", "EXTRA").containsEntry("overwrite", null));
    }

    @Test
    void previewDoesNotChangeThePlan() throws Exception {
        choosePlan();
        String before = planJson();
        preview(sample()).andExpect(status().isOk());
        assertThat(planJson()).isEqualTo(before);
    }

    @Test
    void applyWritesTheTranscriptAndGpaMatchesThePreview() throws Exception {
        choosePlan();
        apply(sample()).andExpect(status().isOk())
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'PSYC 110')].semester").value(4));
        mvc.perform(get("/api/gpa")).andExpect(status().isOk())
                .andExpect(jsonPath("$.cumulativeGpa").value(3.01));

        String plan = planJson();
        assertThat(rows(plan, "SE 115")).extracting(r -> r.get("semester"), r -> r.get("grade"))
                .containsExactly(org.assertj.core.groups.Tuple.tuple(1, "FF"), org.assertj.core.groups.Tuple.tuple(2, "CC"));
        assertThat(rows(plan, "HIST 100")).singleElement()
                .satisfies(r -> assertThat(r).containsEntry("semester", 5).containsEntry("status", "IN_PROGRESS"));
        // Transkriptte olmayan satırlar olduğu gibi kalır (birleştirme)
        assertThat(rows(plan, "FENG 497")).singleElement()
                .satisfies(r -> assertThat(r).containsEntry("status", "NOT_TAKEN"));
    }

    @Test
    void applyingTheSameTranscriptTwiceGivesTheSameResult() throws Exception {
        choosePlan();
        apply(sample()).andExpect(status().isOk());
        String once = planJson();
        preview(sample()).andExpect(jsonPath("$.overwriteCount").value(0))
                .andExpect(jsonPath("$.warnings.length()").value(0));
        apply(sample()).andExpect(status().isOk());
        assertThat(withoutIds(planJson())).isEqualTo(withoutIds(once));
    }

    /** Satır kimlikleri olmadan plan (yeniden eklenen satırların kimliği değişir). */
    private static String withoutIds(String plan) {
        return plan.replaceAll("\"id\":\\d+", "\"id\":0");
    }

    private void grade(String plan, String code, String grade) throws Exception {
        Object id = rows(plan, code).get(0).get("id");
        mvc.perform(put("/api/plan/courses/" + id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\": \"TAKEN\", \"grade\": \"" + grade + "\"}")).andExpect(status().isOk());
    }

    @Test
    void clearingTheImportRestoresTheRowsButKeepsManualGrades() throws Exception {
        choosePlan();
        grade(planJson(), "FENG 497", "BB");
        String before = planJson();
        apply(sample()).andExpect(status().isOk());
        mvc.perform(delete("/api/plan/import")).andExpect(status().isOk());
        assertThat(withoutIds(planJson())).isEqualTo(withoutIds(before));
    }

    @Test
    void rowsEditedByHandAfterTheImportAreKept() throws Exception {
        choosePlan();
        apply(courses(row(1, "MATH 153", 6, "AA"), row(1, "PHYS 100", 6, "BB"))).andExpect(status().isOk());
        grade(planJson(), "MATH 153", "CC");
        mvc.perform(delete("/api/plan/import")).andExpect(status().isOk());
        String plan = planJson();
        assertThat(rows(plan, "MATH 153")).singleElement().satisfies(r -> assertThat(r)
                .containsEntry("grade", "CC").containsEntry("source", "MANUAL"));
        assertThat(rows(plan, "PHYS 100")).singleElement().satisfies(r -> assertThat(r)
                .containsEntry("status", "NOT_TAKEN").containsEntry("grade", null));
    }

    @Test
    void aNewTranscriptReplacesTheOldOne() throws Exception {
        choosePlan();
        apply(courses(row(1, "MATH 153", 6, "AA"), row(2, "XYZ 999", 5, "BB"))).andExpect(status().isOk());
        apply(courses(row(1, "MATH 153", 6, "BB"))).andExpect(status().isOk());
        String plan = planJson();
        assertThat(rows(plan, "XYZ 999")).isEmpty();
        assertThat(rows(plan, "MATH 153")).singleElement().satisfies(r -> assertThat(r)
                .containsEntry("grade", "BB").containsEntry("source", "TRANSCRIPT"));
    }

    @Test
    void resetReturnsThePlanToTheEmptyCurriculum() throws Exception {
        choosePlan();
        String empty = planJson();
        apply(sample()).andExpect(status().isOk());
        grade(planJson(), "FENG 497", "BB");
        mvc.perform(post("/api/plan/reset")).andExpect(status().isOk());
        assertThat(withoutIds(planJson())).isEqualTo(withoutIds(empty));
    }

    @Test
    void existingGradesThatWouldChangeAreReported() throws Exception {
        choosePlan();
        apply(courses(row(1, "MATH 153", 6, "AA"), row(1, "PHYS 100", 6, "BB"))).andExpect(status().isOk());
        String body = preview(courses(row(1, "MATH 153", 6, "CC"), row(1, "PHYS 100", 6, "BB")))
                .andExpect(jsonPath("$.overwriteCount").value(1))
                .andReturn().getResponse().getContentAsString();
        assertThat(placements(body, "MATH 153")).singleElement()
                .satisfies(p -> assertThat(p.get("overwrite")).isEqualTo(
                        Map.of("status", "TAKEN", "grade", "AA", "courseCode", "MATH 153")));
        assertThat(placements(body, "PHYS 100")).singleElement()
                .satisfies(p -> assertThat(p).containsEntry("overwrite", null));
    }

    @Test
    void sameCourseTwiceInOneTermIsSkippedWithAWarning() throws Exception {
        choosePlan();
        preview(courses(row(3, "PSYC 110", 5, "AA"), row(3, "PSYC 110", 5, "BB")))
                .andExpect(jsonPath("$.placements.length()").value(1))
                .andExpect(jsonPath("$.warnings[0]").value("PSYC 110 3. dönemde zaten var; bu satır atlandı"));
    }

    @Test
    void requestsAreValidatedAndNeedAPlanAndAToken() throws Exception {
        preview(sample()).andExpect(status().isNotFound());
        anonymous.perform(post("/api/plan/import/preview").contentType(MediaType.APPLICATION_JSON).content(sample()))
                .andExpect(status().isUnauthorized());
        choosePlan();
        preview(courses(row(13, "CE 101", 5, "AA"))).andExpect(status().isBadRequest());
        preview(courses(row(1, "CE 101", 0, "AA"))).andExpect(status().isBadRequest());
        preview(courses(row(1, "CE 101", 5, "XX"))).andExpect(status().isBadRequest());
        preview("{\"courses\": []}").andExpect(status().isBadRequest());
    }
}
