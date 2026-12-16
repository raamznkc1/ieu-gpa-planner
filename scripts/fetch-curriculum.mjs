#!/usr/bin/env node
// İzmir Ekonomi Üniversitesi bölüm öğretim programlarını (müfredatlarını) resmi ECTS
// sayfalarından (https://ects.ieu.edu.tr) çeker ve her bölüm için
// src/main/resources/curriculum/<bölüm>.json dosyasını yazar.
//
// Kullanım (proje kökünden, Node 18+):
//   node scripts/fetch-curriculum.mjs          # tüm bölümler
//   node scripts/fetch-curriculum.mjs ce se    # yalnızca seçilen bölümler
//
// Uygulama bu JSON dosyalarını açılışta veritabanına yükler; çalışırken siteye gitmez.

import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import https from 'node:https';
import { dirname, join } from 'node:path';
import { rootCertificates } from 'node:tls';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = 'https://ects.ieu.edu.tr/new/';
const OUT_DIR = join(HERE, '..', 'src', 'main', 'resources', 'curriculum');
const DELAY_MS = 1000; // siteyi yormamak için istekler arası bekleme

// ects.ieu.edu.tr sertifika zincirindeki ara sertifikayı (GoDaddy G2) göndermiyor; bu yüzden
// doğrulama kapatılmadan, bu ara sertifika standart kök sertifikalara eklenerek bağlanılır.
// Kaynak: https://certs.godaddy.com/repository/gdig2.crt
const CA = [...rootCertificates, readFileSync(join(HERE, 'godaddy-g2-intermediate.pem'), 'utf8')];

/** Bölümler: key = JSON dosya adı ve API'deki kısa ad (en çok 10 harf), section = sitedeki bölüm adresi. */
const ENGINEERING = {
    level: 'LISANS',
    faculty: 'Mühendislik ve Bilgisayar Bilimleri Fakültesi',
    facultyEn: 'Faculty of Engineering and Computer Science',
};
const ENGINEERING_PROGRAMS = [
    { key: 'ce', section: 'ce.cs.ieu.edu.tr', name: 'Bilgisayar Mühendisliği', nameEn: 'Computer Engineering' },
    { key: 'se', section: 'se.cs.ieu.edu.tr', name: 'Yazılım Mühendisliği', nameEn: 'Software Engineering' },
    { key: 'ie', section: 'is.cs.ieu.edu.tr', name: 'Endüstri Mühendisliği', nameEn: 'Industrial Engineering' },
    { key: 'eee', section: 'ete.cs.ieu.edu.tr', name: 'Elektrik-Elektronik Mühendisliği', nameEn: 'Electrical and Electronics Engineering' },
    { key: 'fe', section: 'dfe.ieu.edu.tr', name: 'Gıda Mühendisliği', nameEn: 'Food Engineering' },
    { key: 'cive', section: 'cie.ieu.edu.tr', name: 'İnşaat Mühendisliği', nameEn: 'Civil Engineering' },
    { key: 'me', section: 'me.ieu.edu.tr', name: 'Makine Mühendisliği', nameEn: 'Mechanical Engineering' },
    { key: 'gbe', section: 'gbe.ieu.edu.tr', name: 'Genetik ve Biyomühendislik', nameEn: 'Genetics and Bioengineering' },
    { key: 'bme', section: 'biomed.ieu.edu.tr', name: 'Biyomedikal Mühendisliği', nameEn: 'Biomedical Engineering' },
    { key: 'mce', section: 'mce.ieu.edu.tr', name: 'Mekatronik Mühendisliği', nameEn: 'Mechatronics Engineering' },
    { key: 'ae', section: 'ae.ieu.edu.tr', name: 'Havacılık ve Uzay Mühendisliği', nameEn: 'Aerospace Engineering' },
];

const faculty = (facultyName, facultyEn) => ({ level: 'LISANS', faculty: facultyName, facultyEn });
const BUSINESS = faculty('İşletme Fakültesi', 'Faculty of Business');
const ARTS_SCIENCES = faculty('Fen-Edebiyat Fakültesi', 'Faculty of Arts and Sciences');
const HEALTH = faculty('Sağlık Bilimleri Fakültesi', 'Faculty of Health Sciences');
const APPLIED = faculty('Uygulamalı Yönetim Bilimleri Yüksekokulu', 'School of Applied Management Sciences');
const LAW = faculty('Hukuk Fakültesi', 'Faculty of Law');
const FINE_ARTS = faculty('Güzel Sanatlar ve Tasarım Fakültesi', 'Faculty of Fine Arts and Design');
const COMMUNICATION = faculty('İletişim Fakültesi', 'Faculty of Communication');

/** Öğretim programları (giriş yılına göre): 2025 ve sonrası, 2020–2024, 2013–2019. */
const CURRICULA = [
    { id: '2025', label: '2025 ve sonrası girişliler', firstYear: 2025, lastYear: null, sid: 'curr' },
    { id: '2020', label: '2020–2024 girişliler', firstYear: 2020, lastYear: 2024, sid: 'curr_before_2025' },
    { id: '2013', label: '2013–2019 girişliler', firstYear: 2013, lastYear: 2019, sid: 'curr_before2020' },
];
// Fizyoterapi ile Beslenme'nin 2013–2019 sayfaları boş
const SINCE_2020 = CURRICULA.slice(0, 2);
// Hukuk'un yıl aralıkları farklı (sayfa başlıklarındaki aralıklar)
const LAW_CURRICULA = [
    CURRICULA[0],
    { id: '2022', label: '2022–2024 girişliler', firstYear: 2022, lastYear: 2024, sid: 'curr_before_2025' },
    { id: '2016', label: '2016–2021 girişliler', firstYear: 2016, lastYear: 2021, sid: 'curr_2021' },
    { id: '2013', label: '2015 ve öncesi girişliler', firstYear: 2013, lastYear: 2015, sid: 'curr_before2020' },
];

// Ön lisans giriş yılları (sayfa başlıklarındaki aralıklar). MYO müfredatları 2024'te (bazı programlarda ayrıca
// 2026'da) değişti. Bağlantısı verilmeyen curr_before_2025 sayfaları komşu sürümün kopyasıdır, kullanılmaz.
const BEFORE_2024 = { id: '2020', label: '2020–2023 girişliler', firstYear: 2020, lastYear: 2023, sid: 'curr_before_2024_myo' };
const MYO_CURRICULA = [
    { id: '2024', label: '2024 ve sonrası girişliler', firstYear: 2024, lastYear: null, sid: 'curr' },
    BEFORE_2024,
    CURRICULA[2],
];
const MYO_CURRICULA_2026 = [
    { id: '2026', label: '2026 ve sonrası girişliler', firstYear: 2026, lastYear: null, sid: 'curr' },
    { id: '2024', label: '2024–2025 girişliler', firstYear: 2024, lastYear: 2025, sid: 'curr_before_2026' },
    BEFORE_2024,
    CURRICULA[2],
];
// SQA ortak programları ile Sağlık Hizmetleri MYO'da yıl bağlantısı ve 2024 değişikliği yok
const SHORT_CURRICULA = [
    { id: '2020', label: '2020 ve sonrası girişliler', firstYear: 2020, lastYear: null, sid: 'curr' },
    CURRICULA[2],
];

const associate = (facultyName, facultyEn) => ({ level: 'ON_LISANS', faculty: facultyName, facultyEn });
const SQA = associate('İEÜ–SQA Uluslararası Ortak Ön Lisans Programları', 'IUE–SQA International Joint Associate Degree Programs');
const VOCATIONAL = associate('Meslek Yüksekokulu', 'Vocational School');
const HEALTH_VOCATIONAL = associate('Sağlık Hizmetleri Meslek Yüksekokulu', 'Vocational School of Health Services');

/** Ön lisans programı; host, bölüm adresinin ".ieu.edu.tr" öncesidir. */
const short = (key, host, name, nameEn, curricula = MYO_CURRICULA) => ({
    key,
    section: `${host}.ieu.edu.tr`,
    name,
    nameEn,
    curricula,
});
const sqa = (key, host, name, nameEn) => short(key, host, `${name} (SQA)`, `${nameEn} (SQA)`, SHORT_CURRICULA);
const health = (key, host, name, nameEn) => short(key, host, name, nameEn, SHORT_CURRICULA);

const inFaculty = (info, programs) => programs.map((d) => ({ curricula: CURRICULA, ...info, ...d }));
const DEPARTMENTS = [
    ...inFaculty(ENGINEERING, ENGINEERING_PROGRAMS),
    ...inFaculty(BUSINESS, [
        { key: 'eco', section: 'eco.ieu.edu.tr', name: 'Ekonomi', nameEn: 'Economics' },
        { key: 'ba', section: 'dba.ieu.edu.tr', name: 'İşletme', nameEn: 'Business Administration' },
        { key: 'log', section: 'dlm.ieu.edu.tr', name: 'Lojistik Yönetimi', nameEn: 'Logistics Management' },
        {
            key: 'psir',
            section: 'ireu.ieu.edu.tr',
            name: 'Siyaset Bilimi ve Uluslararası İlişkiler',
            nameEn: 'Political Science and International Relations',
        },
        {
            key: 'itf',
            section: 'itf.ieu.edu.tr',
            name: 'Uluslararası Ticaret ve Finansman',
            nameEn: 'International Trade and Finance',
        },
        { key: 'acc', section: 'daa.ieu.edu.tr', name: 'Muhasebe ve Denetim', nameEn: 'Accounting and Auditing' },
    ]),
    ...inFaculty(ARTS_SCIENCES, [
        { key: 'math', section: 'dm.ieu.edu.tr', name: 'Matematik', nameEn: 'Mathematics' },
        { key: 'psy', section: 'psikoloji.ieu.edu.tr', name: 'Psikoloji', nameEn: 'Psychology' },
        {
            key: 'eti',
            section: 'eti.sfl.ieu.edu.tr',
            name: 'İngilizce Mütercim ve Tercümanlık',
            nameEn: 'English Translation and Interpreting',
        },
        { key: 'soc', section: 'soc.ieu.edu.tr', name: 'Sosyoloji', nameEn: 'Sociology' },
        { key: 'phys', section: 'physics.ieu.edu.tr', name: 'Fizik', nameEn: 'Physics' },
    ]),
    ...inFaculty(HEALTH, [
        { key: 'nurs', section: 'nursing.ieu.edu.tr', name: 'Hemşirelik', nameEn: 'Nursing' },
        {
            key: 'physio',
            section: 'ftr.ieu.edu.tr',
            name: 'Fizyoterapi ve Rehabilitasyon',
            nameEn: 'Physiotherapy and Rehabilitation',
            curricula: SINCE_2020,
        },
        {
            key: 'diet',
            section: 'diet.ieu.edu.tr',
            name: 'Beslenme ve Diyetetik',
            nameEn: 'Nutrition and Dietetics',
            curricula: SINCE_2020,
        },
    ]),
    ...inFaculty(APPLIED, [
        {
            key: 'gastro',
            section: 'cam.sams.ieu.edu.tr',
            name: 'Gastronomi ve Mutfak Sanatları',
            nameEn: 'Gastronomy and Culinary Arts',
        },
    ]),
    ...inFaculty(LAW, [
        { key: 'law', section: 'law.ieu.edu.tr', name: 'Hukuk', nameEn: 'Law', curricula: LAW_CURRICULA },
    ]),
    ...inFaculty(FINE_ARTS, [
        { key: 'id', section: 'ent.fadf.ieu.edu.tr', name: 'Endüstriyel Tasarım', nameEn: 'Industrial Design' },
        {
            key: 'vcd',
            section: 'ilt.fadf.ieu.edu.tr',
            name: 'Görsel İletişim Tasarımı',
            nameEn: 'Visual Communication Design',
        },
        { key: 'arch', section: 'mmr.fadf.ieu.edu.tr', name: 'Mimarlık', nameEn: 'Architecture' },
        { key: 'tfd', section: 'mt.fadf.ieu.edu.tr', name: 'Tekstil ve Moda Tasarımı', nameEn: 'Textile and Fashion Design' },
        {
            key: 'iaed',
            section: 'ic.fadf.ieu.edu.tr',
            name: 'İçmimarlık ve Çevre Tasarımı',
            nameEn: 'Interior Architecture and Environmental Design',
        },
    ]),
    ...inFaculty(COMMUNICATION, [
        {
            key: 'pra',
            section: 'pr.comm.ieu.edu.tr',
            name: 'Halkla İlişkiler ve Reklamcılık',
            nameEn: 'Public Relations and Advertising',
        },
        { key: 'nmc', section: 'media.comm.ieu.edu.tr', name: 'Yeni Medya ve İletişim', nameEn: 'New Media and Communication' },
        { key: 'cdm', section: 'cdm.comm.ieu.edu.tr', name: 'Sinema ve Dijital Medya', nameEn: 'Cinema and Digital Media' },
    ]),
    ...inFaculty(SQA, [
        sqa('sqarm', 'uoolp.rm', 'Perakende Satış ve Mağaza Yönetimi', 'Retail Sales and Store Management'),
        sqa('sqahr', 'uoolp.hr', 'İnsan Kaynakları Yönetimi', 'Human Resources Management'),
        sqa('sqaft', 'uoolp.ft', 'Dış Ticaret', 'Foreign Trade'),
        sqa('sqalog', 'uoolp.log', 'Lojistik', 'Logistics'),
        sqa('sqacp', 'uoolp.cp', 'Bilgisayar Programcılığı', 'Computer Programming'),
    ]),
    // Sayfası olmayan MYO programları (alyet, ftdesign, ist, ften, electric, ventilation, labtec, log) ile
    // müfredatı boş olan Adalet MYO (adl) listede yok
    ...inFaculty(VOCATIONAL, [
        short('bank', 'bank.vs', 'Bankacılık ve Sigortacılık', 'Banking and Insurance', MYO_CURRICULA_2026),
        short('cp', 'cp.vs', 'Bilgisayar Programcılığı', 'Computer Programming', MYO_CURRICULA_2026),
        short('ft', 'ft.vs', 'Dış Ticaret', 'Foreign Trade'),
        short('graphic', 'graphic.vs', 'Grafik Tasarım', 'Graphic Design'),
        short('intdes', 'intdesign.vs', 'İç Mekân Tasarımı', 'Interior Design', MYO_CURRICULA_2026),
        short('consttec', 'int.vs', 'İnşaat Teknolojisi', 'Construction Technology', MYO_CURRICULA_2026),
        short('ohs', 'ohs.vs', 'İş Sağlığı ve Güvenliği', 'Occupational Health and Safety'),
        short('archres', 'archres.vs', 'Mimari Restorasyon', 'Architectural Restoration', MYO_CURRICULA_2026),
        short('furdec', 'furdec.vs', 'Mobilya ve Dekorasyon', 'Furniture and Decoration'),
        short('mv', 'mv.vs', 'Muhasebe ve Vergi Uygulamaları', 'Accounting and Tax Applications'),
        short('rtv', 'rtv.vs', 'Radyo ve Televizyon Programcılığı', 'Radio and Television Programming'),
        short('aviation', 'gsm.vs', 'Sivil Hava Ulaştırma İşletmeciliği', 'Civil Air Transportation Management'),
        short('cabin', 'cacs.vs', 'Sivil Havacılık Kabin Hizmetleri', 'Civil Aviation Cabin Services'),
        short('tourism', 'tur.vs', 'Turizm ve Otel İşletmeciliği', 'Tourism and Hotel Management', MYO_CURRICULA_2026),
        short('uic', 'uic.vs', 'Uygulamalı İngilizce ve Çevirmenlik', 'Applied English and Translation'),
    ]),
    ...inFaculty(HEALTH_VOCATIONAL, [
        health('mds', 'mds.shs', 'Tıbbi Dokümantasyon ve Sekreterlik', 'Medical Documentation and Secretarial Studies'),
        health('eldercare', 'ec.shs', 'Yaşlı Bakımı', 'Elderly Care'),
        health('paramedic', 'paramedic.vs', 'İlk ve Acil Yardım', 'First and Emergency Aid'),
        health('imaging', 'mit.shs', 'Tıbbi Görüntüleme Teknikleri', 'Medical Imaging Techniques'),
        health('medlab', 'medlabtec.shs', 'Tıbbi Laboratuvar Teknikleri', 'Medical Laboratory Techniques'),
        health('pt', 'pt.shs', 'Fizyoterapi', 'Physiotherapy'),
        health('optics', 'opt.shs', 'Optisyenlik', 'Opticianry'),
        health('childdev', 'cd.shs', 'Çocuk Gelişimi', 'Child Development'),
    ]),
];

/**
 * Resmi sayfalardaki bilinen hatalar; her çekimde yeniden uygulanır. İki tür:
 * {@code code}: aynı dönem tablosunda tekrarlanan ders teke indirilir (yalnızca ad ve AKTS birebir aynıysa).
 * {@code alternatives}: biri alınan dersler tabloya tek tek yazılıp hepsi toplanmış; ilk satır kalır,
 * havuzu alternatiflerin yayınlanan listelerinin birleşimi olur.
 */
export const CORRECTIONS = [
    {
        program: 'iaed',
        curriculum: '2020',
        code: 'IAEDST 304',
        reason: '8. dönem tablosunda iki kez yazılmış (dönem 34 AKTS); 2025 tablosunda bir kez',
    },
    ...['2025', '2020'].map((curriculum) => ({
        program: 'pra',
        curriculum,
        alternatives: ['POOL 001', 'POOL 002', 'POOL 005', 'POOL 003'],
        name: 'GEC (POOL 001, 002, 003 or 005)',
        reason: '2. dönemde bu dört havuzdan biri alınıyor, sayfa dördünü de topluyor (48 AKTS, toplam 258); POOL 001 listesi yayında değil',
    })),
    {
        program: 'physio',
        curriculum: '2020',
        code: 'FTR 307',
        reason: '5. dönem tablosunda üç kez yazılmış; dönem toplamı 38, resmi mezuniyet toplamı 240 AKTS',
    },
    ...['2025', '2020'].map((curriculum) => ({
        program: 'acc',
        curriculum,
        code: 'POOL 005',
        reason: '3. dönem tablosunda iki kez yazılmış; sayfanın GEC kuralı bu havuzdan 1 ders istiyor (toplam 245)',
    })),
];

/**
 * Toplamı resmi mezuniyet toplamından (lisans 240, ön lisans 120) farklı olduğu halde yayınlanan müfredatlar: dönem tablolarının
 * kendisi bu toplamı veriyor. Gereken AKTS müfredatın kendi toplamıdır. Sayfada ayrıca tabloyla çelişen bir
 * "Toplam AKTS" satırı varsa {@code statedTotalEcts} dolar ve uygulama öğrenciyi uyarır. Listede olmayan ya da toplamı değişen her uyumsuz müfredat "yakında" olur.
 */
export const EXCEPTIONS = [
    { program: 'acc', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'ae', curriculum: '2020', totalEcts: 241, statedTotalEcts: 240, reason: 'sayfada Toplam 240 yazıyor, tablo 241 veriyor, hatalı satır belirlenemedi' },
    { program: 'ae', curriculum: '2013', totalEcts: 242, reason: '1. dönem 31, 5. dönem 31 AKTS' },
    { program: 'ba', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'bme', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'ce', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'cive', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'eco', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'eee', curriculum: '2020', totalEcts: 239, statedTotalEcts: 240, reason: 'sayfada Toplam 240 yazıyor, tablo 239 veriyor, hatalı satır belirlenemedi' },
    { program: 'eee', curriculum: '2013', totalEcts: 238, reason: '1. dönem 31, 3. dönem 31, 7. dönem 26 AKTS' },
    { program: 'eti', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'fe', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'gastro', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'gbe', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'ie', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'itf', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'log', curriculum: '2013', totalEcts: 244, reason: '1. dönem 31, 3. dönem 32, 8. dönem 31 AKTS' },
    { program: 'math', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'me', curriculum: '2020', totalEcts: 241, statedTotalEcts: 240, reason: 'sayfada Toplam 240 yazıyor, tablo 241 veriyor, hatalı satır belirlenemedi' },
    { program: 'me', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31, 3. dönem 31, 4. dönem 29 AKTS' },
    { program: 'phys', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'psir', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'psy', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'se', curriculum: '2013', totalEcts: 239, reason: '1. dönem 31, 5. dönem 28 AKTS' },
    { program: 'soc', curriculum: '2013', totalEcts: 237, reason: '1. dönem 31, 3. dönem 31, 4. dönem 31, 6. dönem 29, 7. dönem 27, 8. dönem 28 AKTS' },
    { program: 'arch', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    { program: 'cdm', curriculum: '2013', totalEcts: 242, statedTotalEcts: 240, reason: 'sayfada 240 yazıyor; 1. dönem 31, 5. dönem 31 AKTS' },
    { program: 'iaed', curriculum: '2020', totalEcts: 238, statedTotalEcts: 240, reason: 'sayfada 240 yazıyor; 6. dönem 28 AKTS (2025 tablosunda IA 302 9 AKTS, burada 7)' },
    { program: 'iaed', curriculum: '2013', totalEcts: 241, statedTotalEcts: 240, reason: 'sayfada 240 yazıyor; 1. dönem 31 AKTS' },
    ...['2013-dm', '2013-pd'].map((curriculum) => ({ program: 'id', curriculum, totalEcts: 241, reason: '1. dönem 31 AKTS' })),
    ...['2013-ram', '2013-n', '2013-b'].map((curriculum) => ({ program: 'nmc', curriculum, totalEcts: 241, reason: '1. dönem 31 AKTS' })),
    { program: 'pra', curriculum: '2013', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    ...['2013-fm', '2013-fd'].map((curriculum) => ({ program: 'tfd', curriculum, totalEcts: 241, reason: '1. dönem 31 AKTS' })),
    { program: 'vcd', curriculum: '2013-md', totalEcts: 241, reason: '1. dönem 31 AKTS' },
    // Ön lisans: mezuniyet koşulları sayfaları (aid=4) 120 AKTS diyor, dönem tabloları farklı
    ...[
        ['sqarm', 121, '1. ve 2. dönem 31, 3. dönem 29'],
        ['sqahr', 122, '1. ve 2. dönem 31'],
        ['sqaft', 122, '1. ve 2. dönem 31'],
        ['sqalog', 121, '1. ve 2. dönem 31, 3. dönem 29'],
        ['sqacp', 121, '1. ve 2. dönem 31, 3. dönem 29'],
    ].flatMap(([program, totalEcts, terms]) =>
        ['2020', '2013'].map((curriculum) => ({ program, curriculum, totalEcts, statedTotalEcts: 120, reason: `${terms} AKTS` })),
    ),
    ...[
        ...['bank', 'cp', 'graphic', 'intdes', 'consttec', 'archres', 'furdec', 'mv', 'rtv', 'aviation', 'tourism', 'uic'],
        ...['mds', 'eldercare', 'paramedic', 'imaging', 'medlab', 'pt', 'optics', 'childdev'],
    ].map((program) => ({ program, curriculum: '2013', totalEcts: 121, statedTotalEcts: 120, reason: '1. dönem 31 AKTS' })),
    { program: 'ft', curriculum: '2013', totalEcts: 122, statedTotalEcts: 120, reason: '1. ve 2. dönem 31 AKTS' },
    { program: 'cabin', curriculum: '2013', totalEcts: 119, statedTotalEcts: 120, reason: '1. dönem 31, 3. dönem 28 AKTS' },
];

/** Müfredatın yayınlanmasını engelleyen toplam hatası; yoksa null. */
export function ectsProblem(program, level, curriculum, total) {
    const official = level === 'ON_LISANS' ? 120 : 240;
    if (total === official) return null;
    const allowed = EXCEPTIONS.some((e) => e.program === program && e.curriculum === curriculum && e.totalEcts === total);
    return allowed ? null : `toplam ${total} AKTS, resmi toplam ${official} (EXCEPTIONS listesinde yok)`;
}

/**
 * Bölümün havuz sayfasında listesi olmayan GEC havuzları. Bir dönemin havuz listesi onu yayınlayan bütün
 * bölümlerde aynı olduğundan, eksik liste aynı dönemin {@code POOL_DONORS} sayfasından alınır.
 */
export const BORROWED_POOLS = [
    { program: 'vcd', pools: ['POOL 003', 'POOL 007'] },
    { program: 'tfd', pools: ['POOL 003', 'POOL 006'] },
    { program: 'pra', pools: ['POOL 002', 'POOL 005'] },
    { program: 'nmc', pools: ['POOL 001', 'POOL 006', 'POOL 007'] },
];
// POOL 001 yalnızca 2013–2019 sayfalarında yayınlanıyor, fizik bölümünde yok
const POOL_DONORS = { 'POOL 001': 'pr.comm.ieu.edu.tr' };
const POOL_DONOR = 'physics.ieu.edu.tr';

/** Alternatif satırların ilkini bırakır; havuzu, {@code pools} içindeki alternatif listelerin birleşimi olur. */
function mergeAlternatives(sections, { alternatives, name }, pools) {
    let applied = false;
    for (const s of sections.filter((s) => semesterOf(s.title))) {
        const rows = alternatives.map((code) => s.courses.find((c) => c.code === code));
        if (rows.some((r) => !r || r.ects !== rows[0].ects)) continue;
        s.courses = s.courses.filter((c) => !rows.slice(1).includes(c));
        s.courses[s.courses.indexOf(rows[0])] = { ...rows[0], name };
        if (s.total !== null) s.total -= (rows.length - 1) * rows[0].ects;
        applied = true;
    }
    if (!applied) return false;
    const listed = alternatives.flatMap((code) => pools.filter((p) => p.key === code));
    const courses = [...new Map(listed.flatMap((p) => p.courses).map((c) => [c.code, c])).values()];
    const key = alternatives[0];
    const others = pools.filter((p) => !alternatives.includes(p.key));
    pools.splice(0, pools.length, ...others, ...(courses.length ? [{ key, area: null, name, courses }] : []));
    return true;
}

/** Düzeltmeleri dönem tablolarına uygular; sayfanın dönem toplamından da çıkarılan AKTS düşülür. */
export function applyCorrections(sections, corrections, where, report = warn, pools = []) {
    for (const correction of corrections) {
        const { code, alternatives } = correction;
        if (alternatives) {
            if (!mergeAlternatives(sections, correction, pools)) {
                report(`${where}: ${alternatives.join('/')} düzeltmesi artık gerekmiyor, CORRECTIONS listesinden silin`);
            }
            continue;
        }
        let applied = false;
        for (const s of sections.filter((s) => semesterOf(s.title))) {
            const copies = s.courses.filter((c) => c.code === code);
            if (copies.length < 2) continue;
            const [first, ...rest] = copies;
            if (rest.some((c) => c.name !== first.name || c.ects !== first.ects)) {
                const rows = copies.map((c) => `"${c.name}" (${c.ects} AKTS)`).join(', ');
                report(`${where}: ${code} satırları farklı, düzeltme uygulanmadı: ${rows}`);
                applied = true;
                continue;
            }
            s.courses = s.courses.filter((c) => !rest.includes(c));
            if (s.total !== null) s.total -= rest.length * first.ects;
            applied = true;
        }
        if (!applied) report(`${where}: ${code} düzeltmesi artık gerekmiyor, CORRECTIONS listesinden silin`);
    }
}

const COURSE_CODE = /^[A-ZÇĞİÖŞÜ]{2,6} \d{3,4}[A-Z]?$/;
// Harf notu verilmeyen (S/U) stajlar ("Internship", "Summer Training"ın eski adıdır);
// diğer staj/uygulama adları elle kontrol için uyarı verir
const UNGRADED = /Summer Training|Internship/i;
const MAYBE_UNGRADED = /\bStaj|Practicum|Clinical Practice|Field Study|Field Work|Workplace Training/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function get(url) {
    return new Promise((resolve, reject) => {
        const req = https.get(url, { ca: CA, headers: { 'User-Agent': 'ieu-gpa-planner curriculum fetcher' } }, (res) => {
            if (res.statusCode !== 200) {
                res.resume();
                reject(new Error(`${url} → HTTP ${res.statusCode}`));
                return;
            }
            res.setEncoding('utf8');
            let body = '';
            res.on('data', (chunk) => (body += chunk));
            res.on('end', () => resolve(body));
        });
        req.setTimeout(30000, () => req.destroy(new Error(`${url} → zaman aşımı`)));
        req.on('error', (err) => reject(new Error(`${url} → ${err.code ?? err.message}`)));
    });
}

async function fetchPage(url) {
    const html = await get(url);
    await sleep(DELAY_MS);
    return html;
}

function decode(s) {
    return s
        .replace(/&nbsp;/g, ' ')
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

const cellText = (html) => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

/**
 * Sayfadaki tabloları başlıklarına göre bölümlere ayırır. Tüm tablolarda (dönem tabloları ve
 * havuz sayfası) sütun sırası aynıdır: 0 = kod, 2 = ders adı, 6 = AKTS.
 */
export function parseSections(html) {
    const start = html.indexOf('col-md-9'); // sol menüyü atla
    const main = start >= 0 ? html.slice(start) : html;
    const sections = [];
    let current = null;
    for (const chunk of main.split(/<tr\b/i).slice(1)) {
        const row = chunk.split(/<\/tr>/i)[0];
        const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => cellText(m[1]));
        const isTitle = /^[^>]*class="title"/.test(row) || /^[^>]*>\s*<td[^>]*class="title"/.test(row);
        if (isTitle) {
            current = { title: cells[0] ?? '', courses: [], total: null, skipped: [] };
            sections.push(current);
            continue;
        }
        if (!current || cells.length === 0) continue;
        const code = (cells[0] ?? '').replace(/\s+/g, ' ');
        if (cells.length >= 7 && COURSE_CODE.test(code)) {
            current.courses.push({ code, name: cells[2], ects: Number(cells[6]) });
        } else if (/^(Toplam|Total)\b/i.test(cells[0])) {
            current.total = Number(cells.at(-1));
        } else if (cells.length >= 7 && code !== 'Code' && (code || cells[2])) {
            current.skipped.push(cells.join(' | '));
        }
    }
    return sections;
}

function pageTitle(html) {
    const m = html.match(/<h[1-4][^>]*>([^<]*Course Structure[^<]*)</i);
    return m ? cellText(m[1]) : null;
}

/** "3. Year Spring Semester" → {area: null, semester: 6}; "X ALANI - 3. Year Fall Semester" → area dolu. */
export function semesterOf(title) {
    const m = title.match(/^(?:(.+?)\s+[-–]\s+)?(\d)\. Year (Fall|Spring) Semester/i);
    if (!m) return null;
    return { area: m[1] ?? null, semester: (Number(m[2]) - 1) * 2 + (m[3].toLowerCase() === 'fall' ? 1 : 2) };
}

/** Dönem tablosundaki bir satırın türü ve (yer tutucuysa) dolduran havuz. */
function classify(code) {
    if (/^ELEC \d+$/.test(code)) return { type: 'ELECTIVE', pool: 'ELECTIVE' };
    if (/^TMD \d+$/.test(code)) return { type: 'ELECTIVE', pool: 'COMPLEMENTARY' };
    if (/^POOL \d+$/.test(code)) return { type: 'POOL', pool: code };
    return { type: 'COMPULSORY', pool: null };
}

/** Dönem dışı tablo başlığı → havuz anahtarı (ve varsa alan). */
export function poolOf(title) {
    if (/^Elective Courses$/i.test(title)) return { key: 'ELECTIVE', area: null };
    if (/^Complementary Engineering Courses$/i.test(title)) return { key: 'COMPLEMENTARY', area: null };
    if (/^(Restricted|Kısıtlı) Elective Courses$/i.test(title)) return { key: 'RESTRICTED', area: null };
    const pool = title.match(/^(POOL \d+)\s*-\s*/);
    if (pool) return { key: pool[1], area: null };
    const area = title.match(/^(.+?)\s+[-–]\s+Elective Courses$/i);
    return area ? { key: 'ELECTIVE', area: area[1] } : null;
}

const warnings = [];
const warn = (msg) => {
    warnings.push(msg);
    console.warn('  ! ' + msg);
};

function collectPools(sections, where) {
    const pools = [];
    for (const s of sections) {
        if (semesterOf(s.title)) continue;
        const pool = poolOf(s.title);
        if (!pool) {
            if (s.courses.length > 0) warn(`${where}: tanınmayan tablo "${s.title}" (${s.courses.length} ders) atlandı`);
            continue;
        }
        if (s.courses.length === 0) continue;
        const name = pool.key.startsWith('POOL ') ? s.title.replace(/^POOL \d+\s*-\s*/, '') : s.title;
        pools.push({ ...pool, name, courses: s.courses });
    }
    return pools;
}

const ASCII = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };

/** Alanların resmi Türkçe sayfadaki (lang=tr) adları, İngilizce ada göre. */
export const AREA_NAMES_TR = {
    'Broadcasting': 'Yayıncılık',
    'Design Management': 'Tasarım Yönetimi',
    'Fashion Design': 'Moda Tasarımı',
    'Fashion Management': 'Moda İşletmeciliği',
    'Multimedia Design': 'Multimedya Tasarımı',
    'News': 'Habercilik',
    'Product Design': 'Ürün Tasarımı',
    'Research and Management': 'Araştırma ve Yönetim',
};

/** "MULTIMEDIA DESIGN SPECIALIZATION" → ad "Multimedia Design", kısa ad "md". */
export function areaName(title) {
    const words = title.replace(/\s+(SPECIALIZATION|EXPERTISE)( AREA)?$/i, '').trim().split(/\s+/);
    const name = words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ').replace(/ And /g, ' and ');
    const slug = name
        .toLowerCase()
        .split(/\s+/)
        .map((w) => ASCII[w[0]] ?? w[0])
        .join('')
        .replace(/[^a-z]/g, '');
    return { name, slug };
}

/** Aynı anahtarlı havuzları tek havuzda birleştirir (ders tekrarı olmadan). */
function mergePools(pools) {
    const merged = new Map();
    for (const pool of pools) {
        const target = merged.get(pool.key);
        if (!target) {
            merged.set(pool.key, { ...pool, name: pool.area ? 'Elective Courses' : pool.name, area: null });
            continue;
        }
        const known = new Set(target.courses.map((c) => c.code));
        target.courses = [...target.courses, ...pool.courses.filter((c) => !known.has(c.code))];
    }
    return [...merged.values()];
}

/**
 * Tablolardan alan başına bir müfredat (alan yoksa tek). Alan müfredatı: o alanın dönem tabloları,
 * alanın kapsamadığı dönemlerde ortak tablolar; seçmeli havuzu alanınki (yoksa ortak). Dönem
 * tabloları alana ayrılmamışsa alan adlı seçmeli listelerin hepsi birlikte sunulur.
 */
export function buildVariants(sections, extraPools = [], where = '') {
    const semesterSections = sections.map((s) => ({ ...s, sem: semesterOf(s.title) })).filter((s) => s.sem);
    const areas = [...new Set(semesterSections.map((s) => s.sem.area).filter(Boolean))];
    const collected = [...collectPools(sections, where), ...extraPools];
    const allPools = areas.length ? collected : mergePools(collected);
    return (areas.length ? areas : [null]).map((area) => {
        const own = new Set(semesterSections.filter((s) => area && s.sem.area === area).map((s) => s.sem.semester));
        const used = semesterSections
            .filter((s) => (s.sem.area ? s.sem.area === area : !own.has(s.sem.semester)))
            .sort((a, b) => a.sem.semester - b.sem.semester);
        const courses = [];
        const problems = [];
        for (const s of used) {
            const sum = s.courses.reduce((acc, c) => acc + c.ects, 0);
            if (s.total !== null && s.total !== sum) {
                problems.push(`${s.sem.semester}. dönem AKTS toplamı ${sum}, sayfada ${s.total}`);
            }
            for (const c of s.courses) {
                if (MAYBE_UNGRADED.test(c.name)) warn(`${where}: "${c.code} ${c.name}" S/U olabilir, kontrol edin`);
                const ungraded = UNGRADED.test(c.name) ? { graded: false } : {};
                courses.push({ ...c, semester: s.sem.semester, ...classify(c.code), ...ungraded });
            }
        }
        const areaPools = allPools.filter((p) => area && p.area === area);
        const pools = allPools
            .filter((p) => !p.area && !areaPools.some((a) => a.key === p.key))
            .concat(areaPools)
            .map(({ key, name, courses }) => ({ key, name, courses }));
        for (const c of courses.filter((c) => c.pool)) {
            if (!pools.some((p) => p.key === c.pool)) problems.push(`${c.code} için "${c.pool}" havuzunda ders yok`);
        }
        return { area: area && areaName(area), courses, pools, problems };
    });
}

/** {@code BORROWED_POOLS}'ta yazılı eksik listeleri, aynı dönemin verici havuz sayfasından ekler. */
async function borrowPools(program, needed, poolUrl, pools, where) {
    const borrowed = BORROWED_POOLS.find((b) => b.program === program)?.pools ?? [];
    for (const key of borrowed.filter((k) => needed.has(k) && !pools.some((p) => p.key === k))) {
        const donorUrl = poolUrl.replace(/section=[^&]*/, `section=${POOL_DONORS[key] ?? POOL_DONOR}`);
        const donor = collectPools(parseSections(await fetchPage(donorUrl)), `${where}/pool`);
        // 2025+ ve 2020–2024 sayfalarında POOL 001 listesi hiçbir bölümde yok
        pools.push(...donor.filter((p) => p.key === key));
    }
}

/**
 * Bir sayfanın müfredatları.Doğrulanamayanlar {@code unavailable} olarak döner (uygulamada "yakında").
 */
async function fetchCurriculum(dept, curr) {
    const url = `${BASE}akademik.php?section=${dept.section}&sid=${curr.sid}`;
    const where = `${dept.key}/${curr.id}`;
    const html = await fetchPage(url);
    const sections = parseSections(html);
    // "Diğer Notlar" gibi serbest metin tablolarındaki satırlar ders değildir
    for (const s of sections.filter((s) => semesterOf(s.title) || poolOf(s.title))) {
        for (const row of s.skipped) warn(`${where}: "${s.title}" tablosunda okunamayan satır: ${row}`);
    }

    // GEC/GED havuzlarının ders listeleri ayrı bir sayfada
    const extraPools = [];
    const needed = new Set(
        sections
            .filter((s) => semesterOf(s.title))
            .flatMap((s) => s.courses.map((c) => c.code))
            .filter((code) => /^POOL \d+$/.test(code)),
    );
    if (needed.size) {
        const link = html.match(/href="(akademik\.php\?section=[^"]*&(?:amp;)?sid=pool[^"]*)"/);
        if (link) {
            const poolUrl = BASE + decode(link[1]);
            extraPools.push(...collectPools(parseSections(await fetchPage(poolUrl)), `${where}/pool`));
            await borrowPools(dept.key, needed, poolUrl, extraPools, where);
        } else {
            warn(`${where}: POOL dersleri var ama havuz sayfası bağlantısı bulunamadı`);
        }
    }
    const corrections = CORRECTIONS.filter((c) => c.program === dept.key && c.curriculum === curr.id);
    applyCorrections(sections, corrections, where, warn, extraPools);

    const curricula = [];
    const unavailable = [];
    for (const v of buildVariants(sections, extraPools, where)) {
        const meta = {
            id: v.area ? `${curr.id}-${v.area.slug}` : curr.id,
            label: curr.label,
            ...(v.area ? { area: AREA_NAMES_TR[v.area.name] ?? v.area.name, areaEn: v.area.name } : {}),
            firstYear: curr.firstYear,
            lastYear: curr.lastYear,
        };
        if (v.area && !AREA_NAMES_TR[v.area.name]) warn(`${where}: "${v.area.name}" alanının Türkçe adı yok, AREA_NAMES_TR'ye ekleyin`);
        const semesters = new Set(v.courses.map((c) => c.semester));
        const expected = dept.level === 'ON_LISANS' ? 4 : 8;
        if (semesters.size !== expected) v.problems.push(`${semesters.size} dönem bulundu (${expected} bekleniyordu)`);
        const totalEcts = v.courses.reduce((acc, c) => acc + c.ects, 0);
        const mismatch = ectsProblem(dept.key, dept.level, meta.id, totalEcts);
        if (mismatch) v.problems.push(mismatch);
        if (v.problems.length) {
            v.problems.forEach((p) => warn(`${where}: YAYINLANMADI: ${p}`));
            unavailable.push(meta);
            continue;
        }
        console.log(`  ${dept.key}/${meta.id}: ${v.courses.length} ders, ${totalEcts} AKTS, ${v.pools.length} havuz`);
        const stated = EXCEPTIONS.find((e) => e.program === dept.key && e.curriculum === meta.id)?.statedTotalEcts;
        curricula.push({
            ...meta,
            sourceUrl: url,
            sourceTitle: pageTitle(html),
            totalEcts,
            ...(stated ? { statedTotalEcts: stated } : {}),
            courses: v.courses,
            pools: v.pools,
        });
    }
    return { curricula, unavailable };
}

/** Okunabilir ve küçük diff'ler için: her ders tek satırda. */
function format(data) {
    return (
        JSON.stringify(data, null, 2).replace(/\{\n\s+"code"[^{}]*?\n\s+\}/g, (block) =>
            block.replace(/\n\s+/g, ' ').replace(/ \}$/, ' }'),
        ) + '\n'
    );
}

async function main() {
    const wanted = process.argv.slice(2);
    const unknown = wanted.filter((k) => !DEPARTMENTS.some((d) => d.key === k));
    if (unknown.length) {
        console.error(`Bilinmeyen bölüm: ${unknown.join(', ')}. Geçerli: ${DEPARTMENTS.map((d) => d.key).join(', ')}`);
        process.exit(1);
    }
    const departments = wanted.length ? DEPARTMENTS.filter((d) => wanted.includes(d.key)) : DEPARTMENTS;
    await mkdir(OUT_DIR, { recursive: true });

    for (const dept of departments) {
        console.log(`${dept.name} (${dept.key})`);
        const curricula = [];
        const unavailable = [];
        for (const curr of dept.curricula) {
            const result = await fetchCurriculum(dept, curr);
            curricula.push(...result.curricula);
            unavailable.push(...result.unavailable);
        }
        const data = {
            key: dept.key,
            name: dept.name,
            nameEn: dept.nameEn,
            level: dept.level,
            faculty: dept.faculty,
            facultyEn: dept.facultyEn,
            source: `${BASE}akademik.php?section=${dept.section}`,
            curricula,
            ...(unavailable.length ? { unavailable } : {}),
        };
        await writeFile(join(OUT_DIR, `${dept.key}.json`), format(data), 'utf8');
    }
    console.log(warnings.length ? `\n${warnings.length} uyarı var, yukarıya bakın.` : '\nUyarı yok.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((err) => {
        console.error(err.message ?? err);
        process.exit(1);
    });
}
