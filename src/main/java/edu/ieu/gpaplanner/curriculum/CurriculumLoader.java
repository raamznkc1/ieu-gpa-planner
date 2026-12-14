package edu.ieu.gpaplanner.curriculum;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;

/**
 * Uygulama açılırken src/main/resources/curriculum/*.json dosyalarındaki müfredatları
 * veritabanına yükler. Her dosyanın SHA-256 özeti saklanır: dosya değişmediyse bölüm olduğu gibi
 * kalır, değiştiyse bölüm silinip yeniden yazılır. Artık dosyası olmayan bölümler silinir.
 *
 * <p>Yükleme, tüm bean'ler oluşturulduktan sonra ama web sunucusu istek kabul etmeden önce yapılır;
 * böylece uygulama açıldığında müfredatlar her zaman hazırdır.
 */
@Component
public class CurriculumLoader implements SmartInitializingSingleton {

    static final String LOCATION = "classpath*:curriculum/*.json";

    private static final Logger log = LoggerFactory.getLogger(CurriculumLoader.class);

    private final DepartmentRepository departments;
    private final ObjectMapper mapper;
    private final TransactionTemplate transaction;

    public CurriculumLoader(DepartmentRepository departments, ObjectMapper mapper,
            PlatformTransactionManager transactionManager) {
        this.departments = departments;
        this.mapper = mapper;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    @Override
    public void afterSingletonsInstantiated() {
        transaction.executeWithoutResult(status -> {
            try {
                load();
            } catch (IOException e) {
                throw new UncheckedIOException("Müfredat dosyaları okunamadı", e);
            }
        });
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
        Department department = new Department(data.key(), data.name(), data.nameEn(), data.level(), data.faculty(),
                data.facultyEn(), data.source(), hash);
        if (data.unavailable() != null) {
            for (CurriculumData.Unavailable u : data.unavailable()) {
                Curriculum unavailable = Curriculum.unavailable(u.id(), u.label(), u.firstYear(), u.lastYear(),
                        data.source());
                unavailable.setArea(u.area(), u.areaEn());
                department.addCurriculum(unavailable);
            }
        }
        for (CurriculumData.Program program : data.curricula()) {
            Curriculum curriculum = new Curriculum(program.id(), program.label(), program.firstYear(),
                    program.lastYear(), program.sourceUrl(), program.totalEcts());
            curriculum.setStatedTotalEcts(program.statedTotalEcts());
            curriculum.setArea(program.area(), program.areaEn());
            int position = 0;
            for (CurriculumData.Course c : program.courses()) {
                curriculum.addCourse(new CurriculumCourse(c.semester(), position++, c.code(), c.name(), c.ects(),
                        c.type(), c.pool(), !Boolean.FALSE.equals(c.graded())));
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
