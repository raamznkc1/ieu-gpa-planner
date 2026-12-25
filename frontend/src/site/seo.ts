// Herkese açık sayfaların adresleri ve <head> bilgileri (derlemede prerender edilir, bkz. prerender.tsx)
import type { Lang } from '../i18n';

export const SITE = 'https://ieugpa.app';

export type PageId = 'home' | 'gpa' | 'final' | 'attendance' | 'faq';

export const PAGE_PATHS: Record<PageId, Record<Lang, string>> = {
  home: { tr: '/', en: '/en' },
  gpa: { tr: '/gno-hesaplama', en: '/en/gpa-calculator' },
  final: { tr: '/final-hesaplama', en: '/en/final-grade-calculator' },
  attendance: { tr: '/devamsizlik-hesaplama', en: '/en/attendance-calculator' },
  faq: { tr: '/sss', en: '/en/faq' },
};

export const META: Record<PageId, Record<Lang, { title: string; description: string }>> = {
  home: {
    tr: {
      title: 'IEU GPA · İEÜ GNO Hesaplama ve Not Planlayıcı',
      description:
        'IEU GPA Calculator: İzmir Ekonomi GPA hesaplama. İEÜ GNO ve dönem ortalamanı gör, hedef GNO ile mezuniyetini planla. Ücretsiz.',
    },
    en: {
      title: 'IEU GPA · IUE GPA Calculator and Planner',
      description:
        'Free IEU GPA Calculator for Izmir University of Economics students: see your IUE GPA and CGPA, set a target and track graduation.',
    },
  },
  gpa: {
    tr: {
      title: 'İEÜ GNO Hesaplama: harf notu katsayıları ve örnek · IEU GPA',
      description:
        'İEÜ GNO (not ortalaması) nasıl hesaplanır? Harf notu katsayı tablosu, AKTS ağırlıklı örnek, ders tekrarı ve ortalamaya girmeyen notlar.',
    },
    en: {
      title: 'IEU GPA Calculator: grade points and a worked example',
      description:
        'How IUE GPA is calculated: letter grade points, an ECTS-weighted example, retaken courses and grades that do not count.',
    },
  },
  final: {
    tr: {
      title: 'Finalden kaç almalıyım? Final notu hesaplama · IEU GPA',
      description:
        'Vize ve final ağırlığına göre finalden kaç alman gerektiğini hesapla. Örnekli anlatım ve çan (bağıl) değerlendirmeye kısa giriş.',
    },
    en: {
      title: 'What do I need on the final? Final grade calculator · IEU GPA',
      description:
        'Work out the final exam score you need from your midterm and the weights, with an example and a short introduction to curve grading.',
    },
  },
  attendance: {
    tr: {
      title: 'İEÜ devamsızlık hesaplama: kaç saat hakkım var? · IEU GPA',
      description:
        'İEÜ devamsızlık hakkını saat olarak hesapla: haftalık ders saati ve devam sınırından örnek hesap, NA notunun GNO’ya etkisi.',
    },
    en: {
      title: 'IUE attendance calculator: how many hours can I miss? · IEU GPA',
      description:
        'Calculate your absence allowance in hours from weekly class hours and the attendance requirement, and see how NA affects your GPA.',
    },
  },
  faq: {
    tr: {
      title: 'Sık sorulan sorular · IEU GPA (İEÜ GNO planlayıcı)',
      description:
        'IEU GPA hakkında: veriler nerede saklanır, transkript neden cihazdan çıkmaz, ücretsiz mi, İEÜ’nün resmi sitesi mi?',
    },
    en: {
      title: 'Frequently asked questions · IEU GPA planner',
      description:
        'About IEU GPA: where your data is stored, why your transcript stays on your device, is it free, and is it an official IUE site?',
    },
  },
};
