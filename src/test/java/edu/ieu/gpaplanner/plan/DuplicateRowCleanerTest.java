package edu.ieu.gpaplanner.plan;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import edu.ieu.gpaplanner.curriculum.CourseType;
import edu.ieu.gpaplanner.grade.LetterGrade;
import edu.ieu.gpaplanner.support.TestAuth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;

/** Düzeltilen müfredatlardan kalan çift satırlar eski planlardan temizlenir. */
@SpringBootTest
@AutoConfigureMockMvc
class DuplicateRowCleanerTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private DuplicateRowCleaner cleaner;

    @Autowired
    private StudyPlanRepository plans;

    @Autowired
    private TransactionTemplate transaction;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        mockMvc = TestAuth.asUser(context, TestAuth.register(context, anonymous, "ogrenci@std.ieu.edu.tr"));
    }

    private void choose(String department, String curriculum) throws Exception {
        mockMvc.perform(put("/api/plan").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"department\": \"%s\", \"curriculum\": \"%s\"}".formatted(department, curriculum)))
                .andExpect(status().isOk());
    }

    /** Veri düzeltilmeden önce oluşmuş gibi: aynı yerin fazladan bir kopyası. */
    private static PlanCourse copy(StudyPlan plan) {
        PlanCourse row = PlanCourse.fromCurriculum(5, plan.nextPosition(5), "FTR 307",
                "Research Design and Biostatistics", 4, CourseType.COMPULSORY, null);
        plan.addCourse(row);
        return row;
    }

    private List<PlanCourse> rows(String slot) {
        return transaction.execute(s -> plans.findAll().getFirst().getCourses().stream()
                .filter(c -> slot.equals(c.getSlotCode()))
                .toList());
    }

    @Test
    void removesOnlyUntouchedCopies() throws Exception {
        choose("physio", "2020");
        transaction.executeWithoutResult(s -> {
            StudyPlan plan = plans.findAll().getFirst();
            copy(plan).setProgress(PlanStatus.TAKEN, LetterGrade.BB);
            copy(plan);
        });

        assertThat(cleaner.clean()).isEqualTo(new DuplicateRowCleaner.Result(1, 2));

        assertThat(rows("FTR 307")).singleElement().extracting(PlanCourse::getGrade).isEqualTo(LetterGrade.BB);
        assertThat(cleaner.clean()).isEqualTo(new DuplicateRowCleaner.Result(0, 0));
    }

    @Test
    void keepsCopiesWhoseStatusWasChanged() throws Exception {
        choose("physio", "2020");
        transaction.executeWithoutResult(s -> {
            StudyPlan plan = plans.findAll().getFirst();
            plan.getCourses().stream().filter(c -> "FTR 307".equals(c.getSlotCode())).findFirst().orElseThrow()
                    .setProgress(PlanStatus.IN_PROGRESS, null);
            copy(plan).setProgress(PlanStatus.TAKEN, null);
        });

        assertThat(cleaner.clean()).isEqualTo(new DuplicateRowCleaner.Result(0, 0));
        assertThat(rows("FTR 307")).hasSize(2);
    }

    @Test
    void leavesSlotsThatTheCurriculumRepeats() throws Exception {
        choose("me", "2020");

        assertThat(cleaner.clean()).isEqualTo(new DuplicateRowCleaner.Result(0, 0));
        assertThat(rows("POOL 006")).hasSize(2);
    }
}
