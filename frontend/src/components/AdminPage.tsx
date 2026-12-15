import { t } from '../i18n';
import { AdminExamSchedule } from './AdminExamSchedule';
import { AdminFeedback } from './AdminFeedback';
import { AdminStats } from './AdminStats';

/** Yönetim sayfası: kullanım sayıları ve gelen geri bildirimler. Erişimi sunucu denetler (ADMIN_EMAILS). */
export function AdminPage() {
  return (
    <div className="flex max-w-5xl flex-col gap-6 motion-safe:animate-fade-up">
      <header>
        <h1 className="text-2xl font-black tracking-tight">{t('Yönetim')}</h1>
        <p className="muted text-sm">{t('Sitenin kullanımı ve gelen geri bildirimler.')}</p>
      </header>
      <AdminStats />
      <AdminExamSchedule />
      <AdminFeedback />
    </div>
  );
}
