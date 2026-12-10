package edu.ieu.gpaplanner.plan;

import java.util.List;
import java.util.Set;

import edu.ieu.gpaplanner.curriculum.UngradedCourses;
import edu.ieu.gpaplanner.grade.LetterGrade;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Stajlar notsuz sayılmadan önce girilmiş harf notlarını açılışta S/U'ya çevirir. */
@Component
public class UngradedGradeFixer {

    private static final Logger log = LoggerFactory.getLogger(UngradedGradeFixer.class);

    private final StudyPlanRepository plans;
    private final UngradedCourses ungraded;

    public UngradedGradeFixer(StudyPlanRepository plans, UngradedCourses ungraded) {
        this.plans = plans;
        this.ungraded = ungraded;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void fix() {
        Set<String> codes = ungraded.codes();
        if (codes.isEmpty()) {
            return;
        }
        List<PlanCourse> courses = plans.findCoursesWithLetterGrade(codes, LetterGrade.S, LetterGrade.U);
        courses.forEach(c -> c.setProgress(c.getStatus(), c.getGrade().asPassFail()));
        if (!courses.isEmpty()) {
            log.info("{} staj notu S/U'ya çevrildi", courses.size());
        }
    }
}
