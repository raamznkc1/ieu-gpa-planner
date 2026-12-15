import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError, type OfficialExamRow } from '../api';
import { readScheduleFile, type ScheduleRow } from '../examSchedule';
import { formatDay } from '../exams';
import { t } from '../i18n';
import { confirmDialog } from './ConfirmDialog';

type Kind = 'MIDTERM' | 'FINAL';

const kindLabel = (kind: Kind) => (kind === 'MIDTERM' ? t('Vize programı') : t('Final programı'));

/** Yönetici: vize/final sınav programı PDF'i. PDF tarayıcıda okunur; yalnızca onaylanan satırlar sunucuya gider. */
export function AdminExamSchedule({ read = readScheduleFile }: { read?: (file: File) => Promise<ScheduleRow[]> }) {
  const [kind, setKind] = useState<Kind>('MIDTERM');
  const [uploaded, setUploaded] = useState<OfficialExamRow[] | null>(null);
  const [rows, setRows] = useState<ScheduleRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    try {
      setUploaded(await api.adminOfficialExams());
    } catch (err) {
      setMessage({ text: err instanceof ApiError ? err.message : t('Veriler yüklenemedi'), error: true });
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function choose(file: File | undefined) {
    if (!file) return;
    setMessage(null);
    setBusy(true);
    try {
      const found = await read(file);
      setRows(found);
      if (!found.length) {
        setMessage({ text: t('PDF\'te sınav satırı bulunamadı. Başka bir PDF dene ya da örneği geliştiriciye gönder.'), error: true });
      }
    } catch {
      setRows(null);
      setMessage({ text: t('PDF okunamadı'), error: true });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  async function upload() {
    if (!rows?.length) return;
    setBusy(true);
    try {
      setUploaded(await api.adminReplaceOfficialExams(kind, rows));
      setRows(null);
      setMessage({ text: t('Program yüklendi.'), error: false });
    } catch (err) {
      setMessage({ text: err instanceof ApiError ? err.message : t('Program yüklenemedi'), error: true });
    } finally {
      setBusy(false);
    }
  }

  async function remove(type: Kind) {
    const ok = await confirmDialog(t('{type} programı silinsin mi?', { type: kindLabel(type) }), {
      confirmLabel: t('Sil'),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.adminDeleteOfficialExams(type);
    } catch (err) {
      setMessage({ text: err instanceof ApiError ? err.message : t('Silinemedi'), error: true });
    }
    await reload();
  }

  const counts = (['MIDTERM', 'FINAL'] as const)
    .map((type) => ({ type, n: uploaded?.filter((r) => r.type === type).length ?? 0 }))
    .filter((c) => c.n > 0);

  return (
    <section className="card flex flex-col gap-3" aria-labelledby="official-exams-title">
      <h2 id="official-exams-title" className="text-xl font-black tracking-tight">
        {t('Resmî sınav programı')}
      </h2>
      <p className="muted text-sm">
        {t(
          'Vize ya da final programının PDF\'ini yükle; programdaki dersleri bu dönem alan herkesin sınav takvimine ve Genel Bakış\'a eklenir. Aynı türü tekrar yüklersen öncekinin yerine geçer.',
        )}
      </p>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t('Program türü')}
          <select className="field min-h-11" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
            <option value="MIDTERM">{kindLabel('MIDTERM')}</option>
            <option value="FINAL">{kindLabel('FINAL')}</option>
          </select>
        </label>
        <button type="button" className="btn-primary min-h-11" disabled={busy} onClick={() => input.current?.click()}>
          {t('PDF seç')}
        </button>
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          aria-label={t('PDF seç')}
          onChange={(e) => void choose(e.target.files?.[0])}
        />
      </div>

      {busy && !rows && (
        <p className="muted text-sm" aria-busy="true">
          {t('PDF okunuyor…')}
        </p>
      )}
      {message && (
        <p className={message.error ? 'error' : 'text-sm font-medium text-emerald-700 dark:text-emerald-300'} role={message.error ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}

      {rows && rows.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium">{t('{n} sınav bulundu. Kontrol et, yanlışları çıkar, sonra yükle.', { n: rows.length })}</p>
          <ul className="flex max-h-96 flex-col divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700" aria-label={kindLabel(kind)}>
            {rows.map((r, i) => (
              <li key={`${r.courseCode}-${r.date}-${r.time}`} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="w-24 shrink-0 font-semibold">{r.courseCode}</span>
                <span className="min-w-0 flex-1">
                  {formatDay(r.date, { day: 'numeric', month: 'long', weekday: 'short' })} · {r.time ?? t('Saat yok')}
                  {r.location && <span className="muted"> · {r.location}</span>}
                </span>
                <button
                  type="button"
                  className="btn-danger min-h-9"
                  aria-label={t('{code} satırını çıkar', { code: r.courseCode })}
                  onClick={() => setRows(rows.filter((_, k) => k !== i))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary min-h-11" disabled={busy} onClick={() => void upload()}>
              {t('{n} sınavı yükle', { n: rows.length })}
            </button>
            <button type="button" className="btn min-h-11" disabled={busy} onClick={() => setRows(null)}>
              {t('Vazgeç')}
            </button>
          </div>
        </div>
      )}

      <div>
        <h3 className="text-sm font-bold">{t('Yüklenen programlar')}</h3>
        {uploaded && !counts.length && <p className="muted text-sm">{t('Henüz resmî program yüklenmedi.')}</p>}
        <ul className="mt-1 flex flex-col gap-1">
          {counts.map(({ type, n }) => (
            <li key={type} className="flex items-center justify-between gap-2 text-sm">
              <span>{t('{type}: {n} sınav', { type: kindLabel(type), n })}</span>
              <button type="button" className="btn-danger min-h-9" onClick={() => void remove(type)}>
                {t('Bu programı sil')}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
