import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import type { Transcript } from '../transcript/parseTranscript';
import type { ImportPlacement, ImportPreview } from '../types';
import { formatGpa, GpaCheck, placementLabel, TranscriptImport } from './TranscriptImport';

afterEach(() => {
  vi.restoreAllMocks();
});

const transcript: Transcript = {
  program: 'Bilgisayar Mühendisliği',
  gpa: 3.2,
  warnings: [],
  terms: [
    {
      label: '2024 - 2025 Güz',
      year: 2024,
      season: 'Güz',
      prep: false,
      courses: [
        { code: 'MATH 153', name: 'Genel Matematik I', ects: 6, grade: 'BB' },
        { code: 'GER 101', name: 'Almanca I', ects: 3, grade: 'AA' },
      ],
    },
    {
      label: '2024 - 2025 Bahar',
      year: 2024,
      season: 'Bahar',
      prep: false,
      courses: [{ code: 'CE 345', name: 'Makine Öğrenmesine Giriş', ects: 5, grade: null }],
    },
  ],
};

const placement = (p: Partial<ImportPlacement>): ImportPlacement => ({
  sourceCode: 'MATH 153',
  semester: 1,
  courseCode: 'MATH 153',
  courseName: 'Genel Matematik I',
  ects: 6,
  status: 'TAKEN',
  grade: 'BB',
  kind: 'COMPULSORY',
  slotCode: 'MATH 153',
  poolName: null,
  fromSemester: null,
  overwrite: null,
  ...p,
});

const preview: ImportPreview = {
  placements: [
    placement({ overwrite: { status: 'TAKEN', grade: 'AA', courseCode: 'MATH 153' } }),
    placement({ sourceCode: 'GER 101', courseCode: 'GER 101', courseName: 'Almanca I', ects: 3, grade: 'AA', kind: 'LANGUAGE', slotCode: 'SFL 1013' }),
    placement({
      sourceCode: 'CE 345',
      semester: 2,
      courseCode: 'CE 345',
      courseName: 'Makine Öğrenmesine Giriş',
      ects: 5,
      status: 'IN_PROGRESS',
      grade: null,
      kind: 'POOL',
      slotCode: 'ELEC 001',
      poolName: 'Elective Courses',
      fromSemester: 7,
    }),
  ],
  projectedGpa: 3.2,
  projectedCompletedEcts: 9,
  overwriteCount: 1,
  warnings: [],
};

const pdf = () => new File(['%PDF-1.7 uydurma'], 'transkript.pdf', { type: 'application/pdf' });

function setup(props: Partial<Parameters<typeof TranscriptImport>[0]> = {}) {
  const all = {
    departmentName: 'Bilgisayar Mühendisliği',
    onPreview: vi.fn().mockResolvedValue(preview),
    onApply: vi.fn().mockResolvedValue(undefined),
    readTranscript: vi.fn().mockResolvedValue(transcript),
    ...props,
  };
  render(<TranscriptImport {...all} />);
  return all;
}

async function upload(file = pdf()) {
  await userEvent.upload(screen.getByLabelText('PDF seç'), file);
}

describe('TranscriptImport', () => {
  it('"Transkriptin cihazından çıkmaz" notunu gösterir', () => {
    setup();
    expect(screen.getByText('Transkriptin cihazından çıkmaz.')).toBeInTheDocument();
  });

  it('PDF okunur, sunucuya yalnızca ders bilgileri gider ve önizleme gösterilir', async () => {
    const { onPreview, readTranscript } = setup();
    await upload();

    expect(readTranscript).toHaveBeenCalledTimes(1);
    expect(onPreview).toHaveBeenCalledWith([
      { semester: 1, courseCode: 'MATH 153', courseName: 'Genel Matematik I', ects: 6, grade: 'BB', replacesCode: null },
      { semester: 1, courseCode: 'GER 101', courseName: 'Almanca I', ects: 3, grade: 'AA', replacesCode: null },
      { semester: 2, courseCode: 'CE 345', courseName: 'Makine Öğrenmesine Giriş', ects: 5, grade: null, replacesCode: null },
    ]);

    const table = await screen.findByLabelText('Transkript önizlemesi');
    expect(within(table).getByRole('heading', { name: /1\. dönem/ })).toHaveTextContent('2024 - 2025 Güz');
    expect(within(table).getByText('2. yabancı dil → SFL 1013')).toBeInTheDocument();
    expect(within(table).getByText('Elective Courses → ELEC 001')).toBeInTheDocument();
    expect(within(table).getByText('müfredatta 7. dönem')).toBeInTheDocument();
    expect(within(table).getByText('Alıyorum')).toBeInTheDocument();
  });

  it('üzerine yazılacak notları uyarır ve satırı işaretler', async () => {
    setup();
    await upload();
    expect(await screen.findByText(/1 dersin mevcut notu ya da durumu değişecek/)).toBeInTheDocument();
    expect(screen.getByText('AA → BB')).toBeInTheDocument();
    expect(screen.getByText('AA → BB').closest('li')).toHaveAttribute('data-overwrite', 'true');
  });

  it('onaylanınca plana işler', async () => {
    const { onApply } = setup();
    await upload();
    await userEvent.click((await screen.findAllByRole('button', { name: 'Plana işle (3 ders)' }))[0]);
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(vi.mocked(onApply).mock.calls[0][0]).toHaveLength(3);
    expect(await screen.findByRole('status')).toHaveTextContent('3 ders plana işlendi.');
  });

  it('iptal edilince hiçbir şey işlenmez', async () => {
    const { onApply } = setup();
    await upload();
    await userEvent.click(await screen.findByRole('button', { name: 'İptal' }));
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Transkript önizlemesi')).not.toBeInTheDocument();
    expect(screen.getByLabelText('PDF seç')).toBeInTheDocument();
  });

  it('bölüm farklıysa uyarır', async () => {
    setup({ departmentName: 'Makine Mühendisliği' });
    await upload();
    expect(await screen.findByText(/seçili bölümünle \("Makine Mühendisliği"\) aynı değil/)).toBeInTheDocument();
  });

  it('bozuk PDF\'te anlaşılır bir hata gösterir', async () => {
    const broken = Object.assign(new Error('Invalid PDF structure.'), { name: 'InvalidPDFException' });
    setup({ readTranscript: vi.fn().mockRejectedValue(broken) });
    await upload();
    expect(await screen.findByRole('alert')).toHaveTextContent('Bu dosya okunamadı');
  });

  it('PDF olmayan dosyayı ve dersi olmayan PDF\'i reddeder', async () => {
    const { onPreview } = setup({ readTranscript: vi.fn().mockResolvedValue({ terms: [], warnings: [] }) });
    await userEvent.upload(screen.getByLabelText('PDF seç'), new File(['x'], 'not.txt', { type: 'text/plain' }), {
      applyAccept: false,
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Lütfen PDF dosyası seç.');
    await upload();
    expect(await screen.findByRole('alert')).toHaveTextContent('ders bulunamadı');
    expect(onPreview).not.toHaveBeenCalled();
  });

  it('PDF baytları hiçbir isteğe girmez: istek gövdesinde yalnızca ders alanları var', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(preview), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    );
    setup({ onPreview: api.previewImport, onApply: async (c, y) => void (await api.importTranscript(c, y)) });
    await upload();
    await userEvent.click((await screen.findAllByRole('button', { name: 'Plana işle (3 ders)' }))[0]);

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const keys: string[][] = [];
    for (const [, init] of fetchSpy.mock.calls) {
      const body = (init as RequestInit).body;
      expect(typeof body).toBe('string');
      expect(body as string).not.toContain('%PDF');
      const parsed = JSON.parse(body as string) as { courses: Record<string, unknown>[]; startYear?: unknown };
      keys.push(Object.keys(parsed));
      expect(parsed.startYear === undefined || parsed.startYear === null || typeof parsed.startYear === 'number').toBe(true);
      for (const c of parsed.courses) {
        expect(Object.keys(c).sort()).toEqual(['courseCode', 'courseName', 'ects', 'grade', 'replacesCode', 'semester']);
      }
    }
    // Önizleme yalnızca dersleri, uygulama dersleri ve başlangıç yılını gönderir
    expect(keys).toEqual([['courses'], ['courses', 'startYear']]);
  });
});

describe('placementLabel', () => {
  it('Y. Ders Kod ile zorunlu satıra yerleşen dersi belirtir', () => {
    expect(placementLabel(placement({ sourceCode: 'SE 216', courseCode: 'CE 216' }))).toBe('Zorunlu: CE 216 yerine');
    expect(placementLabel(placement({ kind: 'RETAKE' }))).toBe('Tekrar (ekstra satır)');
    expect(placementLabel(placement({ kind: 'EXTRA' }))).toBe('Ekstra ders');
  });
});

describe('GNO karşılaştırması', () => {
  it('önizlemede transkript GNO\'su uygulamanın hesabıyla aynıysa "tutuyor" der', async () => {
    setup();
    await upload();
    expect(await screen.findByTestId('gpa-check')).toHaveTextContent('GNO tutuyor: transkript ve uygulama 3,20');
  });

  it('önizlemede fark varsa uyarır', async () => {
    setup({ onPreview: vi.fn().mockResolvedValue({ ...preview, projectedGpa: 3.18 }) });
    await upload();
    const check = await screen.findByTestId('gpa-check');
    expect(check).toHaveAttribute('role', 'alert');
    expect(check).toHaveTextContent('GNO farklı: transkriptte 3,20, uygulamanın hesabı 3,18');
  });

  it('plana işledikten sonra uygulamanın GNO\'suyla da karşılaştırır', async () => {
    const onApply = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <TranscriptImport departmentName="Bilgisayar Mühendisliği" currentGpa={null} onPreview={vi.fn().mockResolvedValue(preview)} onApply={onApply} readTranscript={vi.fn().mockResolvedValue(transcript)} />,
    );
    await upload();
    await userEvent.click((await screen.findAllByRole('button', { name: 'Plana işle (3 ders)' }))[0]);
    await screen.findByRole('status');
    rerender(
      <TranscriptImport departmentName="Bilgisayar Mühendisliği" currentGpa={3.2} onPreview={vi.fn()} onApply={onApply} readTranscript={vi.fn()} />,
    );
    expect(screen.getByTestId('gpa-check')).toHaveTextContent('GNO tutuyor');
    rerender(
      <TranscriptImport departmentName="Bilgisayar Mühendisliği" currentGpa={2.9} onPreview={vi.fn()} onApply={onApply} readTranscript={vi.fn()} />,
    );
    expect(screen.getByTestId('gpa-check')).toHaveTextContent('uygulamanın hesabı 2,90');
  });

  it('transkriptte GNO yoksa karşılaştırma göstermez; yuvarlamayı iki hanede yapar', () => {
    const { container } = render(<GpaCheck appGpa={3.2} />);
    expect(container).toBeEmptyDOMElement();
    render(<GpaCheck transcriptGpa={3.4} appGpa={3.4049} />);
    expect(screen.getByTestId('gpa-check')).toHaveTextContent('GNO tutuyor');
    expect(formatGpa(3)).toBe('3,00');
  });
});

describe('TranscriptImport deneme uyarısı', () => {
  const show = (trial?: boolean) =>
    render(<TranscriptImport departmentName="Hukuk" trial={trial} onPreview={vi.fn()} onApply={vi.fn()} />);

  it('yalnızca istendiğinde gösterilir', () => {
    const { unmount } = show(true);
    expect(screen.getByText(/deneme aşamasında/)).toBeInTheDocument();
    unmount();

    show();
    expect(screen.queryByText(/deneme aşamasında/)).not.toBeInTheDocument();
  });
});
