import { formatDecimal, t, tn } from '../i18n';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { ApiError } from '../api';
import { extractLines, loadBrowserPdfJs } from '../transcript/pdfText';
import { parseTranscript, type Transcript } from '../transcript/parseTranscript';
import { mapTerms, type ImportCourse, type TermMapping } from '../transcript/termMapping';
import { gradeTone, STATUS_LABELS, type ImportPlacement, type ImportPreview } from '../types';
import { TONE_CLASSES } from './tones';
import { Icon } from './icons';

/** PDF'i yalnızca tarayıcıda okur; dosya hiçbir yere gönderilmez ve saklanmaz. */
export async function readTranscriptFile(file: File): Promise<Transcript> {
  const data = new Uint8Array(await file.arrayBuffer());
  return parseTranscript(await extractLines(data, await loadBrowserPdfJs()));
}

interface Props {
  /** Uygulamanın şu anki GNO'su (plana işledikten sonra transkriptle karşılaştırılır). */
  currentGpa?: number | null;
  /** Planın bölüm adı (transkriptteki "Program" ile karşılaştırılır). */
  departmentName: string;
  /** Okuyucu bu programın transkriptiyle henüz denenmedi (mühendislik dışı): uyarı gösterilir. */
  trial?: boolean;
  onPreview: (courses: ImportCourse[]) => Promise<ImportPreview>;
  /** startYear: transkriptten çıkan başlangıç yılı (bilinmiyorsa null). */
  onApply: (courses: ImportCourse[], startYear: number | null) => Promise<void>;
  /** Verilirse işlem bitince başarı penceresi açılır ve kısa süre sonra bu çağrılır (ör. Genel Bakış'a git). */
  onDone?: () => void;
  /** Testlerde değiştirilebilir. */
  readTranscript?: (file: File) => Promise<Transcript>;
}

type State =
  | { step: 'idle' }
  | { step: 'reading' }
  | { step: 'preview'; transcript: Transcript; mapping: TermMapping; preview: ImportPreview }
  | { step: 'applying'; transcript: Transcript; mapping: TermMapping; preview: ImportPreview }
  | { step: 'done'; count: number; transcriptGpa?: number };

/** Başarı penceresi bu kadar açık kalır, sonra yönlendirilir. */
const SUCCESS_REDIRECT_MS = 2500;

const KIND_CLASSES: Record<ImportPlacement['kind'], string> = {
  COMPULSORY: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
  LANGUAGE: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  POOL: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  RETAKE: 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300',
  EXTRA: 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300',
};

/** Önizlemede "nereye yerleşecek" etiketi. */
export function placementLabel(p: ImportPlacement): string {
  switch (p.kind) {
    case 'COMPULSORY':
      return p.sourceCode !== p.courseCode ? t('Zorunlu: {code} yerine', { code: p.courseCode }) : t('Zorunlu ders');
    case 'LANGUAGE':
      return `${t('2. yabancı dil')} → ${p.slotCode}`;
    case 'POOL':
      return `${p.poolName ?? t('Havuz')} → ${p.slotCode}`;
    case 'RETAKE':
      return t('Tekrar (ekstra satır)');
    case 'EXTRA':
      return t('Ekstra ders');
  }
}

const normalize = (s: string) => s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();

function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    const fields = Object.values(err.fieldErrors);
    return fields.length > 0 ? fields.join(' · ') : err.message;
  }
  // pdf.js'in "geçersiz/bozuk PDF" hataları
  if (err instanceof Error && /PDFException|FormatError|PasswordException/.test(err.name)) {
    return t("Bu dosya okunamadı. OBS'den indirdiğin transkript PDF'ini seç.");
  }
  return err instanceof Error ? err.message : t('Beklenmeyen bir hata oluştu');
}

/** "Transkriptten notları al": PDF seç → önizleme → onayla. */
export function TranscriptImport({
  currentGpa,
  departmentName,
  trial = false,
  onPreview,
  onApply,
  onDone,
  readTranscript = readTranscriptFile,
}: Props) {
  const [state, setState] = useState<State>({ step: 'idle' });
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const finished = state.step === 'done';

  useEffect(() => {
    if (!finished || !onDone) return;
    const timer = window.setTimeout(onDone, SUCCESS_REDIRECT_MS);
    return () => window.clearTimeout(timer);
  }, [finished, onDone]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError(t('Lütfen PDF dosyası seç.'));
      return;
    }
    setState({ step: 'reading' });
    try {
      const transcript = await readTranscript(file);
      const mapping = mapTerms(transcript.terms);
      if (mapping.courses.length === 0) {
        throw new Error(t("Bu PDF'te ders bulunamadı. İEÜ OBS transkriptini yüklediğinden emin ol."));
      }
      const preview = await onPreview(mapping.courses);
      setState({ step: 'preview', transcript, mapping, preview });
    } catch (err) {
      setError(errorText(err));
      setState({ step: 'idle' });
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function apply() {
    if (state.step !== 'preview') return;
    setError(null);
    setState({ ...state, step: 'applying' });
    try {
      await onApply(state.mapping.courses, state.mapping.startYear);
      setState({ step: 'done', count: state.preview.placements.length, transcriptGpa: state.transcript.gpa });
    } catch (err) {
      setError(errorText(err));
      setState({ ...state, step: 'preview' });
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files[0]);
  }

  const privacy = (
    <p className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
      <Icon name="lock" className="mt-0.5 size-4.5" />
      <span>
        <strong>{t('Transkriptin cihazından çıkmaz.')}</strong>{' '}
        {t('PDF tarayıcında okunur; sunucuya yalnızca ders kodu, adı, AKTS, dönem ve not gider. Dosya hiçbir yerde saklanmaz.')}
      </span>
    </p>
  );

  return (
    <section className="card flex flex-col gap-4" aria-labelledby="transcript-title">
      <div>
        <h2 id="transcript-title" className="flex items-center gap-2 text-base font-bold tracking-tight">
          <Icon name="file" className="size-5" />
          {t('Transkriptten notları al')}
        </h2>
        <p className="muted text-sm">
          {t("OBS'den indirdiğin transkript PDF'ini yükle; dersler ve notlar önce önizlenir, onaylarsan plana işlenir.")}
        </p>
      </div>
      {privacy}
      {trial && (
        <p className="warn">
          {t('Transkript okuma mühendislik dışı programlarda deneme aşamasında: plana işlemeden önce önizlemedeki dersleri ve notları kontrol et.')}
        </p>
      )}

      {(state.step === 'idle' || state.step === 'reading' || state.step === 'done') && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
            dragging
              ? 'border-orange-400 bg-orange-50 dark:bg-orange-500/10'
              : 'border-slate-300 dark:border-slate-700'
          }`}
        >
          {state.step === 'done' && !onDone && (
            <p
              className="flex items-center gap-2 font-semibold text-emerald-700 motion-safe:animate-pop dark:text-emerald-300"
              role="status"
            >
              <Icon name="check" className="size-4.5" />
              {t('{n} ders plana işlendi.', { n: state.count })}
            </p>
          )}
          {state.step === 'done' && !onDone && <GpaCheck transcriptGpa={state.transcriptGpa} appGpa={currentGpa} />}
          <label className="btn-primary cursor-pointer px-5 py-2">
            {state.step === 'reading' ? t('Okunuyor…') : t('PDF seç')}
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={state.step === 'reading'}
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
          </label>
          <span className="muted text-xs">{t('ya da dosyayı buraya sürükle')}</span>
        </div>
      )}

      {state.step === 'done' && onDone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="transcript-done-title"
            className="card flex w-full max-w-sm flex-col items-center gap-3 text-center motion-safe:animate-pop"
          >
            <span
              aria-hidden="true"
              className="grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
              <Icon name="check" className="size-8" />
            </span>
            <h2 id="transcript-done-title" className="text-lg font-bold tracking-tight" role="status">
              {t('{n} ders plana işlendi.', { n: state.count })}
            </h2>
            <GpaCheck transcriptGpa={state.transcriptGpa} appGpa={currentGpa} />
            <p className="muted text-sm">{t('Genel Bakış’a yönlendiriliyorsun…')}</p>
          </div>
        </div>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {(state.step === 'preview' || state.step === 'applying') && (
        <PreviewTable
          transcript={state.transcript}
          mapping={state.mapping}
          preview={state.preview}
          departmentName={departmentName}
          busy={state.step === 'applying'}
          onApply={() => void apply()}
          onCancel={() => {
            setError(null);
            setState({ step: 'idle' });
          }}
        />
      )}
    </section>
  );
}

/** "3.4" → "3,40" (İngilizcede "3.40") */
export const formatGpa = (value: number) => formatDecimal(value, 2);

/**
 * Transkriptteki GNO ile uygulamanın hesabını karşılaştırır (iki ondalıkta).
 * Fark varsa uyarır: ör. bir ders yanlış yere düşmüş ya da müfredatta AKTS'si farklı olabilir.
 */
export function GpaCheck({ transcriptGpa, appGpa }: { transcriptGpa?: number; appGpa?: number | null }) {
  if (transcriptGpa === undefined || appGpa === undefined) return null;
  const same = appGpa !== null && Math.round(appGpa * 100) === Math.round(transcriptGpa * 100);
  if (same) {
    return (
      <p
        className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"
        data-testid="gpa-check"
      >
        <Icon name="check" className="size-4" />
        {t('GNO tutuyor: transkript ve uygulama {gpa}', { gpa: formatGpa(transcriptGpa) })}
      </p>
    );
  }
  return (
    <p className="warn" role="alert" data-testid="gpa-check">
      <Icon name="warning" className="mr-1.5 inline size-4 align-text-bottom" />
      {tn(
        "GNO farklı: transkriptte {transcript}, uygulamanın hesabı {app}. Önizlemede derslerin yerini ve notlarını kontrol et; planda transkriptte olmayan notlu dersler de GNO'yu etkiler.",
        {
          transcript: <strong>{formatGpa(transcriptGpa)}</strong>,
          app: <strong>{appGpa === null ? '—' : formatGpa(appGpa)}</strong>,
        },
      )}
    </p>
  );
}

interface PreviewProps {
  transcript: Transcript;
  mapping: TermMapping;
  preview: ImportPreview;
  departmentName: string;
  busy: boolean;
  onApply: () => void;
  onCancel: () => void;
}

function PreviewTable({ transcript, mapping, preview, departmentName, busy, onApply, onCancel }: PreviewProps) {
  const semesters = [...new Set(preview.placements.map((p) => p.semester))].sort((a, b) => a - b);
  const programMismatch =
    transcript.program !== undefined && normalize(transcript.program) !== normalize(departmentName);

  return (
    <div className="flex flex-col gap-3">
      <GpaCheck transcriptGpa={transcript.gpa} appGpa={preview.projectedGpa} />

      <div className="flex flex-wrap gap-2 text-sm">
        <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold dark:bg-slate-800">
          {t('{n} ders', { n: preview.placements.length })}
        </span>
        <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold dark:bg-slate-800">
          {t('{n} dönem', { n: semesters.length })}
        </span>
        <button type="button" className="btn-primary ml-auto px-4 py-1" onClick={onApply} disabled={busy}>
          {busy ? t('İşleniyor…') : t('Plana işle ({n} ders)', { n: preview.placements.length })}
        </button>
      </div>

      {programMismatch && (
        <p className="warn" role="alert">
          {t('Transkriptteki program ("{program}") seçili bölümünle ("{department}") aynı değil. Doğru bölümü seçtiğinden emin ol.', {
            program: transcript.program ?? '',
            department: departmentName,
          })}
        </p>
      )}
      {preview.overwriteCount > 0 && (
        <p className="warn" role="alert">
          <Icon name="warning" className="mr-1.5 inline size-4 align-text-bottom" />
          {t('{n} dersin mevcut notu ya da durumu değişecek (aşağıda sarıyla işaretli).', { n: preview.overwriteCount })}
        </p>
      )}
      {[...transcript.warnings, ...preview.warnings].length > 0 && (
        <div className="warn" role="alert">
          <p className="font-semibold">{t('Bazı satırlar plana işlenmeyecek:')}</p>
          <ul className="list-disc pl-5">
            {[...transcript.warnings, ...preview.warnings].map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-3" aria-label={t('Transkript önizlemesi')}>
        {semesters.map((semester) => (
          <div key={semester} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <h3 className="flex flex-wrap items-baseline gap-x-2 bg-slate-50 px-3 py-2 text-sm font-bold dark:bg-slate-800/60">
              {t('{n}. dönem', { n: semester })}
              <span className="muted text-xs font-normal">{(mapping.labels[semester] ?? []).join(' + ')}</span>
            </h3>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {preview.placements
                .filter((p) => p.semester === semester)
                .map((p, i) => (
                  <PreviewRow key={`${p.sourceCode}-${i}`} placement={p} />
                ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>
          {t('İptal')}
        </button>
        <button type="button" className="btn-primary px-5 py-2" onClick={onApply} disabled={busy}>
          {busy ? t('İşleniyor…') : t('Plana işle ({n} ders)', { n: preview.placements.length })}
        </button>
      </div>
    </div>
  );
}

function PreviewRow({ placement: p }: { placement: ImportPlacement }) {
  const before = p.overwrite
    ? p.overwrite.grade ?? t(STATUS_LABELS[p.overwrite.status])
    : null;
  const after = p.grade ?? t(STATUS_LABELS[p.status]);
  return (
    <li
      className={`grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-3 py-2 text-sm sm:grid-cols-[6.5rem_1fr_3rem_4rem_minmax(10rem,14rem)] ${
        p.overwrite ? 'bg-amber-50 dark:bg-amber-500/10' : ''
      }`}
      data-overwrite={p.overwrite ? 'true' : undefined}
    >
      <span className="font-mono font-semibold">{p.sourceCode}</span>
      <span className="justify-self-end sm:order-4 sm:justify-self-center">
        {p.grade ? (
          <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${TONE_CLASSES[gradeTone(p.grade)]}`}>
            {p.grade}
          </span>
        ) : (
          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">
            {t('Alıyorum')}
          </span>
        )}
      </span>
      <span className="col-span-2 truncate sm:order-2 sm:col-span-1" title={p.courseName}>
        {p.courseName}
      </span>
      <span className="muted hidden tabular-nums sm:order-3 sm:block">{t('{n} AKTS', { n: p.ects })}</span>
      <span className="col-span-2 flex flex-wrap items-center gap-1.5 sm:order-5 sm:col-span-1">
        <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${KIND_CLASSES[p.kind]}`}>{placementLabel(p)}</span>
        {p.fromSemester != null && <span className="muted text-xs">{t('müfredatta {n}. dönem', { n: p.fromSemester })}</span>}
        {before && (
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
            {before} → {after}
          </span>
        )}
      </span>
    </li>
  );
}
