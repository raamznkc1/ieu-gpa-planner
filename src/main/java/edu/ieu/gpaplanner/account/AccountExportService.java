package edu.ieu.gpaplanner.account;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import edu.ieu.gpaplanner.attendance.AbsenceRepository;
import edu.ieu.gpaplanner.attendance.AttendanceSettingRepository;
import edu.ieu.gpaplanner.common.IpRateLimiter;
import edu.ieu.gpaplanner.curriculum.UngradedCourses;
import edu.ieu.gpaplanner.exam.ExamRepository;
import edu.ieu.gpaplanner.feedback.FeedbackRepository;
import edu.ieu.gpaplanner.gpa.SimulationScenarioRepository;
import edu.ieu.gpaplanner.gradecalc.GradeCalcSetupRepository;
import edu.ieu.gpaplanner.passkey.PasskeyRepository;
import edu.ieu.gpaplanner.plan.PlanCourse;
import edu.ieu.gpaplanner.plan.StudyPlan;
import edu.ieu.gpaplanner.plan.StudyPlanRepository;
import edu.ieu.gpaplanner.push.PushDeviceRepository;
import edu.ieu.gpaplanner.push.PushPreferencesRepository;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.stats.StatsService;
import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * "Verilerimi indir": kullanıcıya ait veriler tek JSON dosyasında, dersleri ayrıca CSV olarak.
 * Yalnızca aşağıda tek tek yazılan alanlar çıkar; şifre özeti, oturum sürümü, takvim anahtarı, passkey
 * kimliği/açık anahtarı ve push adresi/anahtarları hiç okunmaz.
 */
@Service
@Transactional(readOnly = true)
public class AccountExportService {

    /** Kullanıcı başına bir saatte en fazla indirme (JSON ve CSV toplamı). */
    static final int MAX_PER_HOUR = 6;
    /** Excel'in Türkçe ayarında sütunlar noktalı virgülle ayrılır; BOM olmadan harfler bozulur. */
    private static final String CSV_HEADER_TR = "\uFEFFDönem;Ders kodu;Ders adı;AKTS;Durum;Harf notu;Kaynak;S/U\r\n";
    private static final String CSV_HEADER_EN =
            "\uFEFFSemester;Course code;Course name;ECTS;Status;Letter grade;Source;S/U\r\n";

    private final StudyPlanRepository plans;
    private final UngradedCourses ungraded;
    private final SimulationScenarioRepository scenarios;
    private final ExamRepository exams;
    private final AttendanceSettingRepository settings;
    private final AbsenceRepository absences;
    private final GradeCalcSetupRepository gradeSetups;
    private final PasskeyRepository passkeys;
    private final PushPreferencesRepository pushPreferences;
    private final PushDeviceRepository pushDevices;
    private final FeedbackRepository feedback;
    private final StatsService stats;
    private final JsonMapper json;
    private final Clock clock;
    private final IpRateLimiter limiter;

    AccountExportService(StudyPlanRepository plans, SimulationScenarioRepository scenarios, ExamRepository exams,
            AttendanceSettingRepository settings, AbsenceRepository absences, GradeCalcSetupRepository gradeSetups,
            PasskeyRepository passkeys, PushPreferencesRepository pushPreferences, PushDeviceRepository pushDevices,
            FeedbackRepository feedback, StatsService stats, JsonMapper json, Clock clock, UngradedCourses ungraded) {
        this.ungraded = ungraded;
        this.plans = plans;
        this.scenarios = scenarios;
        this.exams = exams;
        this.settings = settings;
        this.absences = absences;
        this.gradeSetups = gradeSetups;
        this.passkeys = passkeys;
        this.pushPreferences = pushPreferences;
        this.pushDevices = pushDevices;
        this.feedback = feedback;
        this.stats = stats;
        this.json = json;
        this.clock = clock;
        this.limiter = new IpRateLimiter(clock, MAX_PER_HOUR, Duration.ofHours(1),
                "Çok fazla indirme isteği. {minutes} dakika sonra tekrar dene.");
    }

    /** {@code english}: değerler (durum, tür, gün...) İngilizce yazılır; alan adları aynı kalır. */
    public byte[] json(AppUser user, boolean english) {
        acquire(user);
        ExportWords words = new ExportWords(english);
        Map<String, Object> root = new LinkedHashMap<>();
        root.put("olusturulmaZamani", text(clock.instant()));
        root.put("hesap", fields("eposta", user.getEmail(), "ad", user.getDisplayName(),
                "olusturmaTarihi", text(user.getCreatedAt()), "hedefGno", user.getTargetGpa(),
                "kendiHarfTablosu", stored(user.getGradeTable())));

        StudyPlan plan = plans.findByOwner(user).orElse(null);
        List<PlanCourse> courses = plan == null ? List.of() : plan.getCourses();
        root.put("plan", plan == null ? null : fields("bolum", plan.getDepartmentCode(),
                "mufredat", plan.getCurriculumCode(), "baslangicYili", plan.getStartYear(),
                "dersler", course(courses, words)));

        Map<Long, PlanCourse> byId = new LinkedHashMap<>();
        courses.forEach(c -> byId.put(c.getId(), c));

        root.put("simulasyonSenaryolari", scenarios.findByOwnerOrderByUpdatedAtDesc(user).stream()
                .map(s -> fields("ad", s.getName(), "guncellemeZamani", text(s.getUpdatedAt()),
                        "icerik", stored(s.getData())))
                .toList());
        root.put("sinavlar", exams.findByCourse_IdIn(byId.keySet()).stream()
                .map(e -> fields("dersKodu", e.getCourse().getCourseCode(), "tur", e.getType().label(english),
                        "tarih", text(e.getDate()), "saat", text(e.getTime()), "yer", e.getLocation(),
                        "not", e.getNote()))
                .toList());
        root.put("devamsizlikAyarlari", settings.findByCourse_IdIn(byId.keySet()).stream()
                .map(s -> fields("dersKodu", code(byId, s.getCourseId()), "teorikSaat", s.getTheoryHours(),
                        "uygulamaSaat", s.getPracticeHours(), "hafta", s.getWeeks(),
                        "teorikDevamYuzdesi", s.getTheoryLimit(), "uygulamaDevamYuzdesi", s.getPracticeLimit(),
                        "teorikHakSaat", s.getTheoryAllowance(), "uygulamaHakSaat", s.getPracticeAllowance(),
                        "dersProgrami", s.getSchedule().stream()
                                .map(c -> fields("gun", words.day(c.day()), "baslangic", text(c.start()),
                                        "saat", c.hours(), "tur", words.kind(c.kind())))
                                .toList()))
                .toList());
        root.put("devamsizlikKayitlari", absences.findByCourse_IdInOrderByDateDescIdDesc(byId.keySet()).stream()
                .map(a -> fields("dersKodu", code(byId, a.getCourseId()), "tarih", text(a.getDate()),
                        "saat", a.getHours(), "tur", words.kind(a.getKind())))
                .toList());
        root.put("notHesaplayiciKurulumlari", gradeSetups.findByCourse_IdIn(byId.keySet()).stream()
                .map(g -> fields("dersKodu", code(byId, g.getCourseId()), "icerik", stored(g.getData())))
                .toList());
        root.put("passkeyler", passkeys.findByUserOrderByCreatedAtAsc(user).stream()
                .map(p -> fields("ad", p.getName(), "eklenmeZamani", text(p.getCreatedAt()),
                        "sonKullanim", text(p.getLastUsedAt())))
                .toList());
        root.put("bildirimTercihleri", pushPreferences.findByUser(user).map(p -> {
            var v = p.values();
            return fields("dersHatirlatma", v.classReminder(), "devamsizlikUyarisi", v.attendanceWarning(),
                    "sinavHatirlatma", v.examReminder(), "notHatirlatma", v.gradeReminder(),
                    "kacDakikaOnce", v.leadMinutes(), "sessizBaslangic", text(v.quietStart()),
                    "sessizBitis", text(v.quietEnd()));
        }).orElse(null));
        root.put("bildirimCihazlari", pushDevices.findByUserOrderById(user).stream()
                .map(d -> fields("cihazAdi", d.getDeviceName(), "eklenmeZamani", text(d.getCreatedAt()),
                        "sonBildirim", text(d.getLastSuccessAt())))
                .toList());
        root.put("geriBildirimler", feedback.findByContactEmailIgnoreCaseOrderByCreatedAt(user.getEmail()).stream()
                .map(f -> fields("tur", words.feedback(f.getType()), "mesaj", f.getMessage(), "iletisimEposta", f.getContactEmail(),
                        "gonderimZamani", text(f.getCreatedAt())))
                .toList());

        stats.record(StatMetric.DATA_EXPORT, null);
        return json.writerWithDefaultPrettyPrinter().writeValueAsBytes(root);
    }

    public byte[] csv(AppUser user, boolean english) {
        acquire(user);
        ExportWords words = new ExportWords(english);
        StringBuilder csv = new StringBuilder(english ? CSV_HEADER_EN : CSV_HEADER_TR);
        List<PlanCourse> courses = plans.findByOwner(user).map(StudyPlan::getCourses).orElse(List.of());
        Set<String> passFail = PlanCourse.ungradedCodes(courses, ungraded.codes());
        courses.forEach(c -> csv
                .append(c.getSemester()).append(';')
                .append(cell(c.getCourseCode())).append(';')
                .append(cell(c.getCourseName())).append(';')
                .append(c.getEcts()).append(';')
                .append(cell(words.status(c.getStatus()))).append(';')
                .append(cell(c.getGrade())).append(';')
                .append(cell(words.source(c.getSource()))).append(';')
                .append(words.yes(!c.isGraded(passFail)))
                .append("\r\n"));
        stats.record(StatMetric.DATA_EXPORT, null);
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    /** Testler için. */
    public void clearLimits() {
        limiter.clear();
    }

    private void acquire(AppUser user) {
        limiter.acquire(Long.toString(user.getId()));
    }

    private List<Map<String, Object>> course(List<PlanCourse> courses, ExportWords words) {
        Set<String> passFail = PlanCourse.ungradedCodes(courses, ungraded.codes());
        return courses.stream()
                .map(c -> fields("donem", c.getSemester(), "dersKodu", c.getCourseCode(), "dersAdi", c.getCourseName(),
                        "akts", c.getEcts(), "durum", words.status(c.getStatus()), "harfNotu", c.getGrade(),
                        "kaynak", words.source(c.getSource()), "suDersi", words.yes(!c.isGraded(passFail))))
                .toList();
    }

    private static String code(Map<Long, PlanCourse> courses, Long id) {
        return courses.get(id).getCourseCode();
    }

    /** Sırası korunan, boş değerlere izin veren ad-değer listesi. */
    private static Map<String, Object> fields(Object... pairs) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            map.put((String) pairs[i], pairs[i + 1]);
        }
        return map;
    }

    private static String text(Object value) {
        return value instanceof Instant i ? i.toString() : value == null ? null : value.toString();
    }

    /** Arayüzün sakladığı metin JSON ise içeriği açılmış olarak, değilse olduğu gibi. */
    private Object stored(String data) {
        if (data == null) {
            return null;
        }
        try {
            return json.readTree(data);
        } catch (JacksonException e) {
            return data;
        }
    }

    /** CSV hücresi: tırnaklanır; formül sanılacak başlangıçların önüne ' konur. */
    private static String cell(Object value) {
        if (value == null) {
            return "";
        }
        String s = value.toString();
        if (!s.isEmpty() && "=+-@\t\r".indexOf(s.charAt(0)) >= 0) {
            s = "'" + s;
        }
        return '"' + s.replace("\"", "\"\"") + '"';
    }
}
