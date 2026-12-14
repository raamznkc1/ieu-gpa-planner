import { useState } from 'react';
import { api, ApiError } from '../api';
import { t } from '../i18n';

/** "Verilerimi indir" düğmeleri: her şey (JSON) ya da yalnızca dersler (CSV, Excel'de açılır). */
export function DataExportButtons() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download(format: 'json' | 'csv') {
    setBusy(true);
    setError(null);
    try {
      const { blob, name } = await api.exportData(format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('Sunucuya ulaşılamadı'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={busy} onClick={() => void download('json')}>
          {t('Verilerimi indir')}
        </button>
        <button type="button" className="btn" disabled={busy} onClick={() => void download('csv')}>
          {t('Derslerim (CSV)')}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function DataExport() {
  return (
    <section className="card flex flex-col gap-3" aria-labelledby="export-title">
      <div>
        <h3 id="export-title" className="text-lg font-bold">
          {t('Verilerim')}
        </h3>
        <p className="muted text-sm">
          {t('Hesabınla birlikte saklanan her şeyi tek dosyada indir. Derslerini ayrıca Excel’de açılan CSV olarak alabilirsin.')}
        </p>
      </div>
      <DataExportButtons />
    </section>
  );
}
