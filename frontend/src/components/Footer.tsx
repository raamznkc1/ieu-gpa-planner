import { t } from '../i18n';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { FeedbackDialog } from './FeedbackDialog';
import { Icon } from './icons';

/** Altbilgideki gizlilik notu: neyin toplandığı (StatsService ile aynı). */
export const PRIVACY_NOTES = [
  "Transkript PDF'in yalnızca tarayıcında okunur, sunucuya gönderilmez.",
  'Kayıt olmadan denerken girdiğin ve transkriptten yüklediğin notlar geçici bir misafir hesabında tutulur; sekmeyi kapatınca silinir, silme isteği ulaşmazsa 2 saat kullanılmayınca silinir.',
  'Devamsızlık takibine girdiğin haftalık saatler, ders programı ve devamsızlık tarihleri hesabınla birlikte saklanır ve yalnızca sana gösterilir; misafirken girdiklerin misafir notların gibi geçicidir.',
  'Sınav takvimine girdiğin tarih, saat, yer ve notlar hesabınla birlikte saklanır; misafirken girdiklerin geçicidir. Takvim aboneliği açarsan gizli bir bağlantı oluşur: bağlantıyı bilen herkes sınav tarihlerini (eklediysen ders programını) görebilir, “Bağlantıyı yenile” eskisini iptal eder.',
  'Bildirimleri açarsan tarayıcının bildirim adresi ve anahtarları, cihaz adın, bildirim tercihlerin ve hangi hatırlatmanın ne zaman gönderildiği hesabınla birlikte saklanır; mesaj şifreli olarak tarayıcının bildirim servisine (Google, Mozilla, Apple, Microsoft) iletilir. Cihazı Ayarlar’dan kaldırınca adresi silinir.',
  "Sitenin ne kadar kullanıldığını görmek için yalnızca günlük toplam sayılar tutulur: sayfa görüntüleme (sayfa adına göre), günlük tekil ziyaretçi, yeni kayıt, kayıt olmadan deneme, transkript yükleme, hedef belirleme, devamsızlık kaydı, sınav ekleme, bildirim aboneliği, gönderilen bildirim, veri indirme ve hesap silme.",
  "Çerez kullanılmaz; IP adresin, tarayıcı bilgin ya da hesabın bu sayılarla birlikte saklanmaz. Aynı kişinin tekrar sayılmaması için bunlar o güne özel rastgele bir anahtarla özetlenip yalnızca bellekte tutulur ve gün bitince silinir.",
  "Tarayıcında \"Do Not Track\" ya da Global Privacy Control açıksa sayaca hiçbir şey gönderilmez.",
  'KVKK kapsamında hangi verilerinin saklandığını öğrenme, bunların bir kopyasını alma ve silinmesini isteme hakkın var.',
  'Bilgi alma ve indirme: Profil sayfasındaki “Verilerimi indir” ile (JSON; dersler ayrıca CSV). Silme: aynı sayfanın en altındaki “Hesabımı sil” ile; misafirken “Misafir verilerimi şimdi sil” ile.',
  'Sorular ve başvurular için: ramazan02004@hotmail.com',
  'Silinen veriler canlı veritabanından hemen kaldırılır. Sitenin ayrıca aldığı bir yedek yoktur; veritabanı sağlayıcısı (Heroku) felaket kurtarma için otomatik yedek tutar ve silinen veri bu yedekler silinene kadar onlarda kalabilir. Heroku bu veritabanı planı için kesin bir süre yayımlamıyor.',
];

export const GITHUB_URL = 'https://github.com/raamznkc1';

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
    </svg>
  );
}

const iconLink =
  'grid size-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white';

/** Sayfanın altı: geliştirici, profil bağlantıları, geri bildirim formu, gizlilik notu ve resmi site olmadığı notu. */
export function Footer({ userEmail }: { userEmail?: string }) {
  const [linkedinUrl, setLinkedinUrl] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .siteInfo()
      .then((info) => active && setLinkedinUrl(info.linkedinUrl))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer className="border-t border-slate-200/70 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800/70 dark:text-slate-400">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-3">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {t('{name} tarafından geliştirildi', { name: 'Ramazan Koç' })}
          </span>
          <span className="flex items-center">
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className={iconLink} aria-label="GitHub" title="GitHub">
              <GitHubIcon />
            </a>
            {linkedinUrl && (
              <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" className={iconLink} aria-label="LinkedIn" title="LinkedIn">
                <LinkedInIcon />
              </a>
            )}
          </span>
        </div>
        <button type="button" className="btn-link inline-flex items-center gap-1.5" onClick={() => setFeedbackOpen(true)}>
          <Icon name="chat" className="size-4" />
          {t('Öneri / Hata bildir')}
        </button>
        <details className="max-w-2xl text-left">
          <summary className="btn-link mx-auto w-fit cursor-pointer text-xs">{t('Gizlilik')}</summary>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 leading-relaxed">
            {PRIVACY_NOTES.map((note) => (
              <li key={note}>{t(note)}</li>
            ))}
          </ul>
        </details>
        <p>
          {t(
            "Bu site İzmir Ekonomi Üniversitesi'nin resmi sitesi değildir. Hesaplamalar bilgi amaçlıdır; resmi not durumun için öğrenci bilgi sistemine bak.",
          )}
        </p>
      </div>
      {feedbackOpen && <FeedbackDialog defaultEmail={userEmail} onClose={() => setFeedbackOpen(false)} />}
    </footer>
  );
}
