package edu.ieu.gpaplanner.plan;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Collections;
import java.util.HashSet;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import edu.ieu.gpaplanner.common.CourseCodes;
import edu.ieu.gpaplanner.curriculum.CourseType;
import edu.ieu.gpaplanner.curriculum.Curriculum;
import edu.ieu.gpaplanner.curriculum.CurriculumCourse;
import edu.ieu.gpaplanner.curriculum.PoolCourse;
import edu.ieu.gpaplanner.gpa.GpaCalculator;
import edu.ieu.gpaplanner.grade.LetterGrade;
import edu.ieu.gpaplanner.plan.TranscriptImportResponse.Kind;
import edu.ieu.gpaplanner.plan.TranscriptImportResponse.Overwrite;

/**
 * Transkriptteki dersleri plandaki satırlara yerleştirir. Önizleme ve uygulama aynı yerleşimleri kullanır;
 * {@link #plan} hiçbir satırı değiştirmez, {@link Result#apply} yerleşimleri yazar.
 *
 * <p>Sıra (dersler dönem sırasıyla işlenir):
 * <ol>
 *   <li>Bu içe aktarmada daha önce yerleşmiş kod → o dönemde <b>tekrar</b> (ekstra satır).</li>
 *   <li>Zorunlu satır: {@code slotCode} dersin koduna (ya da "Y. Ders Kod"una) eşit.</li>
 *   <li>İkinci yabancı dil: {@code XXX 101/102/201/202} → aynı seviyedeki SFL satırı (SFL 1013, SFL 1024,
 *       SFL 201, SFL 202). Ön eki müfredatta ya da havuzlarda geçen dersler dil sayılmaz.</li>
 *   <li>Seçmeli/GEC: ders bir havuzdaysa o havuzun boş satırı (önce aynı dönem, sonra en erken).</li>
 *   <li>Diğer: o dönemde ekstra satır.</li>
 * </ol>
 * Eşleşen müfredat satırı transkriptteki döneme taşınır; böylece dönem ortalamaları transkriptle aynı çıkar.
 * İlgili satır yoksa ya da başka bir dersle doluysa ders ekstra olur.
 */
final class TranscriptImporter {

    private static final Pattern LANGUAGE_CODE = Pattern.compile("^([A-ZÇĞİÖŞÜ]{2,5}) (\\d{3})$");
    private static final String LANGUAGE_SLOT_PREFIX = "SFL ";

    private TranscriptImporter() {
    }

    /** Bir yerleşim: {@code target} null ise yeni ekstra satır açılır. */
    record Move(String sourceCode, PlanCourse target, int semester, String code, String name, int ects, PlanStatus status,
            LetterGrade grade, Kind kind, String poolName, Integer fromSemester, Overwrite overwrite,
            boolean changeCourse, Boolean transcriptPassFail) {

        TranscriptImportResponse.Placement toResponse() {
            return new TranscriptImportResponse.Placement(sourceCode, semester, code, name, ects, status, grade, kind,
                    target == null ? null : target.getSlotCode(), poolName, fromSemester, overwrite);
        }

        GpaCalculator.Attempt toAttempt() {
            return new GpaCalculator.Attempt(code, ects, status == PlanStatus.TAKEN ? grade : null, semester);
        }
    }

    record Result(List<Move> moves, List<String> warnings, List<PlanCourse> untouched, Map<String, Boolean> chosen) {

        TranscriptImportResponse toResponse() {
            List<GpaCalculator.Attempt> attempts = new ArrayList<>();
            untouched.forEach(c -> attempts.add(c.toAttempt()));
            moves.forEach(m -> attempts.add(m.toAttempt()));
            BigDecimal gpa = GpaCalculator.cumulativeGpa(attempts).gpa();
            int overwrites = (int) moves.stream().filter(m -> m.overwrite() != null).count();
            return new TranscriptImportResponse(moves.stream().map(Move::toResponse).toList(), gpa,
                    GpaCalculator.completedEcts(attempts), overwrites, warnings);
        }

        /** Yerleşimleri plana yazar. */
        void apply(StudyPlan plan) {
            for (Move m : moves) {
                PlanCourse course = m.target();
                if (course == null) {
                    course = PlanCourse.extra(m.semester(), plan.nextPosition(m.semester()), m.code(), m.name(),
                            m.ects());
                    plan.addCourse(course);
                } else {
                    if (course.getSemester() != m.semester()) {
                        course.moveTo(m.semester(), plan.nextPosition(m.semester()));
                    }
                    if (m.changeCourse()) {
                        course.setCourse(m.code(), m.name(), m.ects());
                    } else if (course.getEcts() != m.ects()) {
                        course.setCourse(course.getCourseCode(), course.getCourseName(), m.ects());
                    }
                }
                course.setProgress(m.status(), m.grade());
                course.setPassFail(chosen.get(m.code()));
                course.setTranscriptPassFail(m.transcriptPassFail());
                course.setSource(CourseSource.TRANSCRIPT);
            }
        }
    }

    static Result plan(StudyPlan plan, Curriculum curriculum, List<PlanRequests.ImportCourse> input,
            Set<String> byCurriculum, Map<String, Boolean> chosen) {
        Grading grading = new Grading(byCurriculum, chosen);
        List<PlanRequests.ImportCourse> courses = input.stream()
                .sorted(Comparator.comparingInt(PlanRequests.ImportCourse::semester))
                .toList();

        Map<String, List<PoolCourse>> poolsByCode = new HashMap<>();
        Set<String> knownPrefixes = new HashSet<>();
        Map<String, String> names = CourseNames.of(curriculum);
        if (curriculum != null) {
            for (PoolCourse p : curriculum.getPoolCourses()) {
                poolsByCode.computeIfAbsent(p.getCode(), k -> new ArrayList<>()).add(p);
                knownPrefixes.add(prefix(p.getCode()));
            }
            for (CurriculumCourse c : curriculum.getCourses()) {
                if (!c.getCode().startsWith(LANGUAGE_SLOT_PREFIX)) {
                    knownPrefixes.add(prefix(c.getCode()));
                }
            }
        }

        Set<PlanCourse> used = Collections.newSetFromMap(new IdentityHashMap<>());
        Set<String> placedCodes = new HashSet<>();
        Set<String> newExtras = new HashSet<>(); // "dönem|kod"
        List<Move> moves = new ArrayList<>();
        List<String> warnings = new ArrayList<>();

        for (PlanRequests.ImportCourse in : courses) {
            String code = CourseCodes.normalize(in.courseCode());
            // Müfredattaki dersin adı (İngilizce) kullanılır; müfredatta yoksa transkriptteki ad kalır
            String name = names.getOrDefault(code, in.courseName().trim());
            String replaces = in.replacesCode() == null || in.replacesCode().isBlank()
                    ? null : CourseCodes.normalize(in.replacesCode());
            int semester = in.semester();
            PlanStatus status = in.grade() == null ? PlanStatus.IN_PROGRESS : PlanStatus.TAKEN;
            LetterGrade raw = in.grade();
            Boolean fromTranscript = passFailOf(raw);
            LetterGrade grade = grading.gradeFor(code, raw);

            if (placedCodes.contains(code)) {
                addExtra(plan, used, newExtras, moves, warnings, Kind.RETAKE, semester, code, name, in.ects(),
                        status, grade, fromTranscript);
                continue;
            }
            placedCodes.add(code);

            // Zorunlu satır
            Optional<PlanCourse> compulsory = Optional.empty();
            for (String candidate : replaces == null ? List.of(code) : List.of(replaces, code)) {
                compulsory = plan.getCourses().stream()
                        .filter(c -> c.getSlotType() == CourseType.COMPULSORY && candidate.equals(c.getSlotCode())
                                && !used.contains(c))
                        .findFirst();
                if (compulsory.isPresent()) {
                    break;
                }
            }
            if (compulsory.isPresent()) {
                PlanCourse slot = compulsory.get();
                used.add(slot);
                moves.add(move(code, slot, semester, slot.getCourseCode(), slot.getCourseName(), in.ects(), status,
                        grading.gradeFor(slot.getCourseCode(), raw), Kind.COMPULSORY, null, false, fromTranscript));
                continue;
            }

            // İkinci yabancı dil
            Matcher lang = LANGUAGE_CODE.matcher(code);
            if (lang.matches() && !knownPrefixes.contains(lang.group(1)) && !poolsByCode.containsKey(code)) {
                String level = lang.group(2);
                List<PlanCourse> levelSlots = plan.getCourses().stream()
                        .filter(c -> c.getSlotCode() != null && c.getSlotCode().startsWith(LANGUAGE_SLOT_PREFIX)
                                && languageLevel(c.getSlotCode()).equals(level))
                        .toList();
                if (!levelSlots.isEmpty()) {
                    Optional<PlanCourse> free = levelSlots.stream()
                            .filter(c -> !used.contains(c) && isFreeFor(c, code))
                            .findFirst();
                    if (free.isPresent()) {
                        used.add(free.get());
                        moves.add(move(code, free.get(), semester, code, name, in.ects(), status, grade, Kind.LANGUAGE,
                                null, true, fromTranscript));
                        continue;
                    }
                }
            }

            // Seçmeli / GEC havuzu
            List<PoolCourse> pools = poolsByCode.getOrDefault(code, List.of());
            if (!pools.isEmpty()) {
                Set<String> keys = new HashSet<>();
                pools.forEach(p -> keys.add(p.getPoolKey()));
                Optional<PlanCourse> slot = plan.getCourses().stream()
                        .filter(c -> (c.getSlotType() == CourseType.ELECTIVE || c.getSlotType() == CourseType.POOL)
                                && keys.contains(c.getPoolKey()) && !used.contains(c) && isFreeFor(c, code))
                        .min(Comparator.<PlanCourse>comparingInt(c -> c.getSemester() == semester ? 0 : 1)
                                .thenComparingInt(c -> c.getCourseCode().equals(code) ? 0 : 1)
                                .thenComparingInt(PlanCourse::getSemester)
                                .thenComparingInt(PlanCourse::getPosition));
                if (slot.isPresent()) {
                    PlanCourse s = slot.get();
                    used.add(s);
                    String poolName = pools.stream().filter(p -> p.getPoolKey().equals(s.getPoolKey()))
                            .map(PoolCourse::getPoolName).findFirst().orElse(null);
                    moves.add(move(code, s, semester, code, name, in.ects(), status, grade, Kind.POOL, poolName, true,
                            fromTranscript));
                    continue;
                }
            }

            addExtra(plan, used, newExtras, moves, warnings, Kind.EXTRA, semester, code, name, in.ects(), status,
                    grade, fromTranscript);
        }

        List<PlanCourse> untouched = plan.getCourses().stream().filter(c -> !used.contains(c)).toList();
        return new Result(moves, warnings, untouched, chosen);
    }

    /** Transkript notunun söylediği: S/U ise {@code true}, harf notuysa {@code false}, diğerleri {@code null}. */
    private static Boolean passFailOf(LetterGrade grade) {
        if (grade == LetterGrade.S || grade == LetterGrade.U) {
            return true;
        }
        return grade != null && grade.countsInGpa() ? false : null;
    }

    /** Transkript notunu dersin notlanma biçimine uydurur: öğrencinin seçimi, not, müfredat sırasıyla. */
    private record Grading(Set<String> byCurriculum, Map<String, Boolean> chosen) {

        LetterGrade gradeFor(String code, LetterGrade grade) {
            if (grade == null) {
                return null;
            }
            Boolean passFail = chosen.containsKey(code) ? chosen.get(code) : passFailOf(grade);
            boolean ungraded = passFail != null ? passFail : byCurriculum.contains(code);
            return ungraded ? grade.asPassFail() : grade;
        }
    }

    /** Ekstra satır: aynı dönemde aynı kodlu (henüz kullanılmamış) ekstra satır varsa o güncellenir. */
    private static void addExtra(StudyPlan plan, Set<PlanCourse> used, Set<String> newExtras, List<Move> moves,
            List<String> warnings, Kind kind, int semester, String code, String name, int ects, PlanStatus status,
            LetterGrade grade, Boolean fromTranscript) {
        Optional<PlanCourse> existing = plan.getCourses().stream()
                .filter(c -> !c.isCurriculumRow() && c.getSemester() == semester && c.getCourseCode().equals(code)
                        && !used.contains(c))
                .findFirst();
        if (existing.isPresent()) {
            used.add(existing.get());
            moves.add(move(code, existing.get(), semester, code, name, ects, status, grade, kind, null, true,
                    fromTranscript));
            return;
        }
        boolean takenInPlan = plan.getCourses().stream()
                .anyMatch(c -> c.getSemester() == semester && c.getCourseCode().equals(code) && !used.contains(c));
        if (!newExtras.add(semester + "|" + code) || takenInPlan) {
            warnings.add(code + " " + semester + ". dönemde zaten var; bu satır atlandı");
            return;
        }
        moves.add(new Move(code, null, semester, code, name, ects, status, grade, kind, null, null, null, true,
                fromTranscript));
    }

    private static Move move(String sourceCode, PlanCourse target, int semester, String code, String name, int ects, PlanStatus status,
            LetterGrade grade, Kind kind, String poolName, boolean changeCourse, Boolean fromTranscript) {
        Integer from = target.getSemester() == semester ? null : target.getSemester();
        Overwrite overwrite = null;
        boolean changes = target.getStatus() != status || target.getGrade() != grade
                || (changeCourse && !target.getCourseCode().equals(code));
        if (target.getStatus() != PlanStatus.NOT_TAKEN && changes) {
            overwrite = new Overwrite(target.getStatus(), target.getGrade(), target.getCourseCode());
        }
        return new Move(sourceCode, target, semester, code, name, ects, status, grade, kind, poolName, from, overwrite,
                changeCourse, fromTranscript);
    }

    /** Satır boş mu (ya da zaten bu ders mi)? */
    private static boolean isFreeFor(PlanCourse c, String code) {
        return c.getStatus() == PlanStatus.NOT_TAKEN || c.getCourseCode().equals(code);
    }

    /** "SFL 1013" → "101", "SFL 202" → "202". */
    private static String languageLevel(String slotCode) {
        String digits = slotCode.substring(LANGUAGE_SLOT_PREFIX.length()).trim();
        return digits.length() >= 3 ? digits.substring(0, 3) : digits;
    }

    private static String prefix(String code) {
        int space = code.indexOf(' ');
        return space < 0 ? code : code.substring(0, space);
    }
}
