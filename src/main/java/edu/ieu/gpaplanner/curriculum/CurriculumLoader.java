package edu.ieu.gpaplanner.curriculum;

import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

/**
 * Uygulama açılırken src/main/resources/curriculum/*.json dosyalarındaki müfredatları
 * veritabanına yükler. Her dosyanın SHA-256 özeti saklanır: dosya değişmediyse bölüm olduğu gibi
 * kalır, değiştiyse bölüm silinip yeniden yazılır. Artık dosyası olmayan bölümler silinir.
 */
@Component
public class CurriculumLoader implements ApplicationRunner {

    static final String LOCATION = "classpath*:curriculum/*.json";

    private static final Logger log = LoggerFactory.getLogger(CurriculumLoader.class);

    private final DepartmentRepository departments;
    private final ObjectMapper mapper;

    public CurriculumLoader(DepartmentRepository departments, ObjectMapper mapper) {
        this.departments = departments;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws IOException {
        load();
    }

    /** Değişen bölümleri yükler; yüklenen (yeni ya da güncellenen) bölüm sayısını döndürür. */
    @Transactional
    public int load() throws IOException {
        Resource[] files = new PathMatchingResourcePatternResolver().getResources(LOCATION);
        Set<String> seen = new HashSet<>();
        int loaded = 0;
        for (Resource file : files) {
            byte[] bytes;
            try (InputStream in = file.getInputStream()) {
                bytes = in.readAllBytes();
            }
            CurriculumData.DepartmentFile data = mapper.readValue(bytes, CurriculumData.DepartmentFile.class);
            seen.add(data.key());
            String hash = sha256(bytes);

            Department existing = departments.findByCode(data.key()).orElse(null);
            if (existing != null && existing.getDataHash().equals(hash)) {
                continue;
            }
            if (existing != null) {
                departments.delete(existing);
                departments.flush();
            }
            departments.save(toEntity(data, hash));
            loaded++;
        }
        for (Department stale : departments.findAll()) {
            if (!seen.contains(stale.getCode())) {
                departments.delete(stale);
                log.info("Müfredat dosyası kalmayan bölüm silindi: {}", stale.getCode());
            }
        }
        log.info("Müfredat: {} bölüm dosyası, {} tanesi yüklendi/güncellendi", files.length, loaded);
        return loaded;
    }

    private static Department toEntity(CurriculumData.DepartmentFile data, String hash) {
        Department department = new Department(data.key(), data.name(), data.nameEn(), data.source(), hash);
        for (CurriculumData.Program program : data.curricula()) {
            Curriculum curriculum = new Curriculum(program.id(), program.label(), program.firstYear(),
                    program.lastYear(), program.sourceUrl(), program.totalEcts());
            int position = 0;
            for (CurriculumData.Course c : program.courses()) {
                curriculum.addCourse(new CurriculumCourse(c.semester(), position++, c.code(), c.name(), c.ects(),
                        c.type(), c.pool()));
            }
            for (CurriculumData.Pool pool : program.pools()) {
                for (CurriculumData.PoolEntry c : pool.courses()) {
                    curriculum.addPoolCourse(new PoolCourse(pool.key(), pool.name(), c.code(), c.name(), c.ects()));
                }
            }
            department.addCurriculum(curriculum);
        }
        return department;
    }

    private static String sha256(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
