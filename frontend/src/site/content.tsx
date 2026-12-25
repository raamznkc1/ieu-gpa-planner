// Anlatım sayfalarının metinleri (TR ve EN). Kurallar sunucudaki GpaCalculator/LetterGrade/AttendanceCalculator
// ve gradeCalc.ts ile aynı tutulmalı.
import type { ReactNode } from 'react';
import type { Lang } from '../i18n';
import type { PageId } from './seo';

export const FAQ: Record<Lang, [string, string][]> = {
  tr: [
    [
      'Verilerim nerede saklanır?',
      'Hesap açarsan planın, notların ve diğer kayıtların sitenin sunucusundaki veritabanında (Heroku) hesabınla birlikte saklanır ve yalnızca sana gösterilir. Kayıt olmadan denersen geçici bir misafir hesabında tutulur; sekmeyi kapatınca silinir, silme isteği ulaşmazsa 2 saat kullanılmayınca silinir. Hesabını Profil sayfasından silebilirsin.',
    ],
    [
      'Transkriptim neden cihazımdan çıkmaz?',
      'Transkript PDF’i tarayıcının içinde okunur; dosyanın kendisi sunucuya gönderilmez. Planına aktarmayı seçtiğin dersler ve notlar ise GNO hesabı için sunucuda saklanır.',
    ],
    ['IEU GPA ücretsiz mi?', 'Evet, ücretsizdir. Kayıt olmadan da deneyebilirsin.'],
    [
      'Bu, İEÜ’nün resmi sitesi mi?',
      'Hayır. Öğrenci tarafından geliştirilmiştir. Hesaplamalar bilgi amaçlıdır; resmi not durumun için öğrenci bilgi sistemine bak.',
    ],
  ],
  en: [
    [
      'Where is my data stored?',
      'If you create an account, your plan, grades and other records are stored with it in the site’s database (Heroku) and shown only to you. If you try it without signing up, they are kept in a temporary guest account that is deleted when you close the tab, or after 2 idle hours if that request does not arrive. You can delete your account from the Profile page.',
    ],
    [
      'Why does my transcript stay on my device?',
      'The transcript PDF is read inside your browser; the file itself is never sent to the server. The courses and grades you choose to import are stored on the server so your GPA can be calculated.',
    ],
    ['Is IEU GPA free?', 'Yes, it is free. You can also try it without signing up.'],
    [
      'Is this an official IUE website?',
      'No. It is developed by a student. Calculations are for information only; check the student information system for your official grades.',
    ],
  ],
};

const Table = ({ head, rows }: { head: string[]; rows: (string | number)[][] }) => (
  <div className="card overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} scope="col" className="py-1 pr-4">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.join()} className="border-t border-slate-200 dark:border-slate-800">
            {row.map((cell, i) => (
              <td key={i} className="py-1 pr-4">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const H2 = ({ children }: { children: ReactNode }) => (
  <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">{children}</h2>
);

const POINTS = ['4', '3.50', '3', '2.50', '2', '1.50', '1', '0.50', '0', '0'];
const GRADES = ['AA', 'BA', 'BB', 'CB', 'CC', 'DC', 'DD', 'FD', 'FF', 'NA'];
const points = (comma: boolean) =>
  GRADES.map((g, i) => {
    const p = Number(POINTS[i]).toFixed(2);
    return [g, comma ? p.replace('.', ',') : p];
  });

export const CONTENT: Record<Exclude<PageId, 'home'>, Record<Lang, { h1: string; body: ReactNode }>> = {
  gpa: {
    tr: {
      h1: 'İEÜ GNO / not ortalaması hesaplama',
      body: (
        <>
          <p>GNO, derslerin harf notu katsayılarının AKTS ile ağırlıklı ortalamasıdır: Σ(katsayı × AKTS) / Σ(AKTS), iki ondalığa yuvarlanır. IEU GPA bunu senin için yapar.</p>
          <H2>Harf notu katsayıları</H2>
          <Table head={['Harf', 'Katsayı']} rows={points(true)} />
          <H2>AKTS ağırlıklı örnek</H2>
          <Table head={['Ders', 'AKTS', 'Not', 'Katsayı × AKTS']} rows={[['A', 6, 'BA', '21'], ['B', 5, 'CC', '10'], ['C', 4, 'FF', '0']]} />
          <p>GNO = 31 / 15 = <strong>2,07</strong></p>
          <H2>Tekrar alınan ders</H2>
          <p>GNO’da dersin yalnızca en son alınışı sayılır; son not daha düşük olsa bile. Yukarıdaki C dersini tekrar alıp CB (2,50) getirirsen: (21 + 10 + 10) / 15 = <strong>2,73</strong>.</p>
          <H2>Ortalamaya girmeyen notlar</H2>
          <p>S (yeterli), U (yetersiz), W (dersten çekilme), EX (muaf) ve I (eksik) ortalamaya girmez. NA (devamsızlıktan kalma) 0 sayılır ve ortalamaya girer.</p>
        </>
      ),
    },
    en: {
      h1: 'IUE GPA calculation',
      body: (
        <>
          <p>Your CGPA is the ECTS-weighted average of grade points: Σ(points × ECTS) / Σ(ECTS), rounded to two decimals. IEU GPA does this for you.</p>
          <H2>Letter grade points</H2>
          <Table head={['Grade', 'Points']} rows={points(false)} />
          <H2>ECTS-weighted example</H2>
          <Table head={['Course', 'ECTS', 'Grade', 'Points × ECTS']} rows={[['A', 6, 'BA', '21'], ['B', 5, 'CC', '10'], ['C', 4, 'FF', '0']]} />
          <p>GPA = 31 / 15 = <strong>2.07</strong></p>
          <H2>Retaken courses</H2>
          <p>Only the latest attempt counts in the CGPA, even if that grade is lower. Retake course C above and get CB (2.50): (21 + 10 + 10) / 15 = <strong>2.73</strong>.</p>
          <H2>Grades that do not count</H2>
          <p>S (satisfactory), U (unsatisfactory), W (withdrawn), EX (exempt) and I (incomplete) are not part of the average. NA (failed for absence) counts as 0.</p>
        </>
      ),
    },
  },
  final: {
    tr: {
      h1: 'Finalden kaç almalıyım?',
      body: (
        <>
          <p>Ders içi puanın, her bileşenin notu ile ağırlığının çarpımlarının toplamıdır. Gereken final = (hedef puan − vizeden gelen puan) / final ağırlığı.</p>
          <H2>Örnek: vize %40, final %60, vize notun 60</H2>
          <p>Vizeden 60 × 0,40 = 24 puan gelir.</p>
          <Table head={['Hedef ham not', 'Gereken final']} rows={[[60, 60], [70, 77], [80, 94]]} />
          <p>Hangi puanın hangi harfe karşılık geldiği derse ve hocaya göre değişir; ders izlencene bak.</p>
          <H2>Çan (bağıl) değerlendirme</H2>
          <p>Çanda harf, ham nottan değil sınıfa göre konumundan çıkar. Yaygın yöntem T-skorudur: T = 50 + 10 × (notun − sınıf ortalaması) / standart sapma. Örneğin ortalama 55, sapma 15 iken 70 alan öğrencinin T-skoru 60’tır. Harf aralıkları ve çan yöntemi hocaya göre değişir.</p>
        </>
      ),
    },
    en: {
      h1: 'What do I need on the final?',
      body: (
        <>
          <p>Your course score is the sum of each component’s score times its weight. Required final = (target score − points from the midterm) / final weight.</p>
          <H2>Example: midterm 40%, final 60%, you scored 60 on the midterm</H2>
          <p>The midterm gives you 60 × 0.40 = 24 points.</p>
          <Table head={['Target raw score', 'Required final']} rows={[[60, 60], [70, 77], [80, 94]]} />
          <p>Which score earns which letter depends on the course and instructor; check your syllabus.</p>
          <H2>Curve grading</H2>
          <p>With a curve, the letter comes from your position in the class rather than the raw score. A common method is the T-score: T = 50 + 10 × (score − class mean) / standard deviation. With a mean of 55 and a deviation of 15, a score of 70 is a T-score of 60. Letter ranges and curving vary by instructor.</p>
        </>
      ),
    },
  },
  attendance: {
    tr: {
      h1: 'İEÜ devamsızlık hesaplama',
      body: (
        <>
          <p>Devamsızlık hakkı saat üzerinden hesaplanır: haftalık saat × hafta sayısı × (1 − devam sınırı). Uygulamada varsayılan 14 hafta, teorik derste %70 ve uygulamada %80 devamdır.</p>
          <H2>Örnek: haftada 3 saat teorik, 2 saat uygulama</H2>
          <Table head={['Tür', 'Toplam saat', 'Devam sınırı', 'Hak']} rows={[['Teorik', 42, '%70', '12,6 saat'], ['Uygulama', 28, '%80', '5,6 saat']]} />
          <p><strong>Devam oranı derse göre değişebilir; kesin oran için ders izlencene bak.</strong></p>
          <H2>NA notunun GNO’ya etkisi</H2>
          <p>Devamsızlıktan kalırsan NA alırsın; NA 0 sayılır ve dersin AKTS’si ortalamaya girer. Örneğin 24 AKTS’de ortalaman 3,00 iken 6 AKTS’lik bir dersten NA alırsan ortalama 72 / 30 = <strong>2,40</strong> olur.</p>
        </>
      ),
    },
    en: {
      h1: 'IUE attendance calculator',
      body: (
        <>
          <p>Your allowance is counted in hours: weekly hours × weeks × (1 − attendance requirement). The app defaults to 14 weeks, 70% attendance for theory and 80% for practice.</p>
          <H2>Example: 3 theory and 2 practice hours a week</H2>
          <Table head={['Type', 'Total hours', 'Requirement', 'Allowance']} rows={[['Theory', 42, '70%', '12.6 hours'], ['Practice', 28, '80%', '5.6 hours']]} />
          <p><strong>Attendance requirements can differ by course; check the syllabus for the exact rate.</strong></p>
          <H2>How NA affects your GPA</H2>
          <p>Failing for absence gives you NA, which counts as 0 with the course’s ECTS. With a 3.00 average over 24 ECTS, an NA in a 6 ECTS course brings it to 72 / 30 = <strong>2.40</strong>.</p>
        </>
      ),
    },
  },
  faq: {
    tr: { h1: 'Sık sorulan sorular', body: FAQ.tr.map(([q, a]) => <section key={q}><H2>{q}</H2><p>{a}</p></section>) },
    en: { h1: 'Frequently asked questions', body: FAQ.en.map(([q, a]) => <section key={q}><H2>{q}</H2><p>{a}</p></section>) },
  },
};
