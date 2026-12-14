package edu.ieu.gpaplanner.account;

import java.util.List;

import edu.ieu.gpaplanner.attendance.AbsenceRepository;
import edu.ieu.gpaplanner.attendance.AttendanceSettingRepository;
import edu.ieu.gpaplanner.exam.ExamRepository;
import edu.ieu.gpaplanner.feedback.FeedbackRepository;
import edu.ieu.gpaplanner.gpa.SimulationScenarioRepository;
import edu.ieu.gpaplanner.gradecalc.GradeCalcSetupRepository;
import edu.ieu.gpaplanner.passkey.PasskeyRepository;
import edu.ieu.gpaplanner.plan.PlanCourse;
import edu.ieu.gpaplanner.plan.StudyPlanRepository;
import edu.ieu.gpaplanner.push.PushDeviceRepository;
import edu.ieu.gpaplanner.push.PushLogRepository;
import edu.ieu.gpaplanner.push.PushPreferencesRepository;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.stats.StatsService;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.AppUserRepository;
import edu.ieu.gpaplanner.user.OneTimeCodeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Hesabı ve ona bağlı her şeyi tek işlemde siler; bir adım başarısızsa hiçbiri silinmez. Geri bildirimler
 * kalır ama e-postaları kaldırılır. Günlük istatistiklerde kişiye ait hiçbir bilgi yoktur.
 *
 * <p>Kullanıcıya bağlı yeni bir tablo eklenirse burada da silinmelidir.
 */
@Service
public class AccountDeletionService {

    private static final Logger log = LoggerFactory.getLogger(AccountDeletionService.class);

    private final AppUserRepository users;
    private final StudyPlanRepository plans;
    private final SimulationScenarioRepository scenarios;
    private final ExamRepository exams;
    private final AttendanceSettingRepository settings;
    private final AbsenceRepository absences;
    private final GradeCalcSetupRepository gradeSetups;
    private final PasskeyRepository passkeys;
    private final PushPreferencesRepository pushPreferences;
    private final PushDeviceRepository pushDevices;
    private final PushLogRepository pushLogs;
    private final OneTimeCodeRepository codes;
    private final FeedbackRepository feedback;
    private final StatsService stats;

    AccountDeletionService(AppUserRepository users, StudyPlanRepository plans, SimulationScenarioRepository scenarios,
            ExamRepository exams, AttendanceSettingRepository settings, AbsenceRepository absences,
            GradeCalcSetupRepository gradeSetups, PasskeyRepository passkeys,
            PushPreferencesRepository pushPreferences, PushDeviceRepository pushDevices, PushLogRepository pushLogs,
            OneTimeCodeRepository codes, FeedbackRepository feedback, StatsService stats) {
        this.users = users;
        this.plans = plans;
        this.scenarios = scenarios;
        this.exams = exams;
        this.settings = settings;
        this.absences = absences;
        this.gradeSetups = gradeSetups;
        this.passkeys = passkeys;
        this.pushPreferences = pushPreferences;
        this.pushDevices = pushDevices;
        this.pushLogs = pushLogs;
        this.codes = codes;
        this.feedback = feedback;
        this.stats = stats;
    }

    @Transactional
    public void delete(Long userId) {
        AppUser user = users.findById(userId).orElseThrow();
        plans.findByOwner(user).ifPresent(plan -> {
            List<Long> ids = plan.getCourses().stream().map(PlanCourse::getId).toList();
            exams.deleteAll(exams.findByCourse_IdIn(ids));
            absences.deleteAll(absences.findByCourse_IdInOrderByDateDescIdDesc(ids));
            settings.deleteAll(settings.findByCourse_IdIn(ids));
            gradeSetups.deleteAll(gradeSetups.findByCourse_IdIn(ids));
            plans.delete(plan);
        });
        scenarios.deleteAll(scenarios.findByOwnerOrderByUpdatedAtDesc(user));
        passkeys.deleteAll(passkeys.findByUserOrderByCreatedAtAsc(user));
        pushLogs.deleteByUserId(userId);
        pushDevices.deleteByUserId(userId);
        pushPreferences.findByUser(user).ifPresent(pushPreferences::delete);
        codes.deleteByUser(user);
        feedback.anonymize(user.getEmail());
        // Takvim anahtarı, hedef ve oturum sürümü kullanıcı satırındadır: satır gidince token'lar da geçersiz olur
        users.delete(user);
        stats.record(StatMetric.ACCOUNT_DELETE, null);
        log.info("Kullanıcı {} silindi", userId);
    }
}
