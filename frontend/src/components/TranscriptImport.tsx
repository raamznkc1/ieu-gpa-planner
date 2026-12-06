import { useRef, useState, type DragEvent } from 'react';
import { ApiError } from '../api';
import { extractLines, loadBrowserPdfJs } from '../transcript/pdfText';
import { parseTranscript, type Transcript } from '../transcript/parseTranscript';
import { mapTerms, type ImportCourse, type TermMapping } from '../transcript/termMapping';
import { gradeTone, STATUS_LABELS, type ImportPlacement, type ImportPreview } from '../types';
import { TONE_CLASSES } from './tones';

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
  onPreview: (courses: ImportCourse[]) => Promise<ImportPreview>;
  /** startYear: transkriptten çıkan başlangıç yılı (bilinmiyorsa null). */
  onApply: (courses: ImportCourse[], startYear: number | null) => Promise<void>;
  /** Testlerde değiştirilebilir. */
  readTranscript?: (file: File) => Promise<Transcript>;
}

type State =
  | { step: 'idle' }
  | { step: 'reading' }
  | { step: 'preview'; transcript: Transcript; mapping: TermMapping; preview: ImportPreview }
  | { step: 'applying'; transcript: Transcript; mapping: TermMapping; preview: ImportPreview }
  | { step: 'done'; count: number; transcriptGpa?: number };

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
      return p.sourceCode !== p.courseCode ? `Zorunlu: ${p.courseCode} yerine` : 'Zorunlu ders';
    case 'LANGUAGE':
      return `2. yabancı dil → ${p.slotCode}`;
    case 'POOL':
      return `${p.poolName ?? 'Havuz'} → ${p.slotCode}`;
    case 'RETAKE':
      return 'Tekrar (ekstra satır)';
    case 'EXTRA':
      return 'Ekstra ders';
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
    return 'Bu dosya okunamadı. OBS\'den indirdiğin transkript PDF\'ini seç.';
  }
  return err instanceof Error ? err.message : 'Beklenmeyen bir hata oluştu';
}

/** "Transkriptten notları al": PDF seç → önizleme → onayla. */
export function TranscriptImport({
  currentGpa,
  departmentName,
  onPreview,
  onApply,
  readTranscript = readTranscriptFile,
}: Props) {
  const [state, setState] = useState<State>({ step: 'idle' });
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Lütfen PDF dosyası seç.');
      return;
    }
    setState({ step: 'reading' });
    try {
      const transcript = await readTranscript(file);
      const mapping = mapTerms(transcript.terms);
      if (mapping.courses.length === 0) {
        throw new Error('Bu PDF\'te ders bulunamadı. İEÜ OBS transkriptini yüklediğinden emin ol.');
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
      <span aria-hidden="true">🔒</span>
      <span>
        <strong>Transkriptin cihazından çıkmaz.</strong> PDF tarayıcında okunur; sunucuya yalnızca ders kodu, adı, AKTS,
        dönem ve not gider. Dosya hiçbir yerde saklanmaz.
      </span>
    </p>
  );

  return (
    <section className="card flex flex-col gap-4" aria-labelledby="transcript-title">
      <div>
        <h2 id="transcript-title" className="text-base font-bold tracking-tight">
          📄 Transkriptten notları al
        </h2>
        <p className="muted text-sm">
          OBS'den indirdiğin transkript PDF'ini yükle; dersler ve notlar önce önizlenir, onaylarsan plana işlenir.
        </p>
      </div>
      {privacy}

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
          {state.step === 'done' && (
            <p className="font-semibold text-emerald-700 motion-safe:animate-pop dark:text-emerald-300" role="status">
              ✓ {state.count} ders plana işlendi.
            </p>
          )}
          {state.step === 'done' && <GpaCheck transcriptGpa={state.transcriptGpa} appGpa={currentGpa} />}
          <label className="btn-primary cursor-pointer px-5 py-2">
            {state.step === 'reading' ? 'Okunuyor…' : 'PDF seç'}
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={state.step === 'reading'}
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
          </label>
          <span className="muted text-xs">ya da dosyayı buraya sürükle</span>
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

/** "3.4" → "3,40" */
export const formatGpa = (value: number) => value.toFixed(2).replace('.', ',');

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
        className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"
        data-testid="gpa-check"
      >
        ✓ GNO tutuyor: transkript ve uygulama {formatGpa(transcriptGpa)}
      </p>
    );
  }
  return (
    <p className="warn" role="alert" data-testid="gpa-check">
      ⚠️ GNO farklı: transkriptte <strong>{formatGpa(transcriptGpa)}</strong>, uygulamanın hesabı{' '}
      <strong>{appGpa === null ? '—' : formatGpa(appGpa)}</strong>. Önizlemede derslerin yerini ve notlarını kontrol et;
      planda transkriptte olmayan notlu dersler de GNO'yu etkiler.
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
          {preview.placements.length} ders
        </span>
        <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold dark:bg-slate-800">
          {semesters.length} dönem
        </span>
      </div>

      {programMismatch && (
        <p className="warn" role="alert">
          Transkriptteki program ("{transcript.program}") seçili bölümünle ("{departmentName}") aynı değil. Doğru
          bölümü seçtiğinden emin ol.
        </p>
      )}
      {preview.overwriteCount > 0 && (
        <p className="warn" role="alert">
          ⚠️ {preview.overwriteCount} dersin mevcut notu ya da durumu değişecek (aşağıda sarıyla işaretli).
        </p>
      )}
      {[...transcript.warnings, ...preview.warnings].length > 0 && (
        <div className="warn" role="alert">
          <p className="font-semibold">Bazı satırlar plana işlenmeyecek:</p>
          <ul className="list-disc pl-5">
            {[...transcript.warnings, ...preview.warnings].map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-3" aria-label="Transkript önizlemesi">
        {semesters.map((semester) => (
          <div key={semester} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <h3 className="flex flex-wrap items-baseline gap-x-2 bg-slate-50 px-3 py-2 text-sm font-bold dark:bg-slate-800/60">
              {semester}. dönem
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
          İptal
        </button>
        <button type="button" className="btn-primary px-5 py-2" onClick={onApply} disabled={busy}>
          {busy ? 'İşleniyor…' : `Plana işle (${preview.placements.length} ders)`}
        </button>
      </div>
    </div>
  );
}

function PreviewRow({ placement: p }: { placement: ImportPlacement }) {
  const before = p.overwrite
    ? p.overwrite.grade ?? STATUS_LABELS[p.overwrite.status]
    : null;
  const after = p.grade ?? STATUS_LABELS[p.status];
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
            Alıyorum
          </span>
        )}
      </span>
      <span className="col-span-2 truncate sm:order-2 sm:col-span-1" title={p.courseName}>
        {p.courseName}
      </span>
      <span className="muted hidden tabular-nums sm:order-3 sm:block">{p.ects} AKTS</span>
      <span className="col-span-2 flex flex-wrap items-center gap-1.5 sm:order-5 sm:col-span-1">
        <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${KIND_CLASSES[p.kind]}`}>{placementLabel(p)}</span>
        {p.fromSemester != null && <span className="muted text-xs">müfredatta {p.fromSemester}. dönem</span>}
        {before && (
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
            {before} → {after}
          </span>
        )}
      </span>
    </li>
  );
}
