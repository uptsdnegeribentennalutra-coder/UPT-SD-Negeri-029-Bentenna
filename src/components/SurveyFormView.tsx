import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Lock,
  Send,
  Share2,
} from 'lucide-react';
import {
  ALL_QUESTIONS,
  FIELD_LIMITS,
  HUBUNGAN_OPTIONS,
  HubunganOption,
  KELAS_OPTIONS,
  KelasOption,
  KEPUASAN_UMUM_OPTIONS,
  KepuasanUmumOption,
  LIKERT_OPTIONS,
  LikertScore,
  OPEN_QUESTIONS,
  REKOMENDASI_OPTIONS,
  RekomendasiOption,
  SCHOOL_INFO,
  ScoreKey,
  SURVEY_DIMENSIONS,
} from '../data/surveyInstrument';
import {
  ScoreMap,
  submitSurveyResponse,
  SurveySettingsData,
} from '../lib/surveyService';

const DRAFT_STORAGE_KEY = 'sdn029_bentenna_survey_draft_2026_v1';

interface DraftState {
  step: number;
  namaOrangTua: string;
  kelasAnak: KelasOption | '';
  hubungan: HubunganOption | '';
  scores: Partial<Record<ScoreKey, LikertScore>>;
  kelebihan: string;
  perluDiperbaiki: string;
  harapan: string;
  saranLainnya: string;
  kepuasanKeseluruhan: KepuasanUmumOption | '';
  rekomendasi: RekomendasiOption | '';
}

const INITIAL_DRAFT: DraftState = {
  step: 0,
  namaOrangTua: '',
  kelasAnak: '',
  hubungan: '',
  scores: {},
  kelebihan: '',
  perluDiperbaiki: '',
  harapan: '',
  saranLainnya: '',
  kepuasanKeseluruhan: '',
  rekomendasi: '',
};

const STEPS = [
  { id: 0, shortLabel: 'Pengantar & Identitas', sectionCode: 'Bagian A–C' },
  { id: 1, shortLabel: 'Pelayanan & Manajemen', sectionCode: 'Bagian D.1' },
  { id: 2, shortLabel: 'Pembelajaran & Guru', sectionCode: 'Bagian D.2' },
  { id: 3, shortLabel: 'Komunikasi Orang Tua', sectionCode: 'Bagian D.3' },
  { id: 4, shortLabel: 'Sarana & Lingkungan', sectionCode: 'Bagian D.4' },
  { id: 5, shortLabel: 'Karakter & Peserta Didik', sectionCode: 'Bagian D.5' },
  { id: 6, shortLabel: 'Masukan & Penilaian Umum', sectionCode: 'Bagian E–F' },
] as const;

interface SurveyFormViewProps {
  settings: SurveySettingsData;
  surveyUrl: string;
  onNavigateShare: () => void;
}

interface ReceiptData {
  id: string;
  kelasAnak: KelasOption;
  hubungan: HubunganOption;
  namaOrangTua: string;
  submittedAt: Date;
}

export const SurveyFormView: React.FC<SurveyFormViewProps> = ({
  settings,
  surveyUrl,
  onNavigateShare,
}) => {
  const [draft, setDraft] = useState<DraftState>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<DraftState>;
        return {
          ...INITIAL_DRAFT,
          ...parsed,
          scores: parsed.scores ?? {},
        };
      }
    } catch {
      // Ignore invalid local draft
    }
    return INITIAL_DRAFT;
  });

  const [stepError, setStepError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  useEffect(() => {
    if (receipt) return;
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [draft, receipt]);

  const answeredCount = useMemo(
    () => ALL_QUESTIONS.filter((q) => draft.scores[q.key] !== undefined).length,
    [draft.scores]
  );

  const progressPercent = useMemo(() => {
    const identityPoints = (draft.kelasAnak ? 1 : 0) + (draft.hubungan ? 1 : 0);
    const closingPoints =
      (draft.kepuasanKeseluruhan ? 1 : 0) + (draft.rekomendasi ? 1 : 0);
    const totalPoints = 2 + ALL_QUESTIONS.length + 2; // 29 mandatory items
    const completed = identityPoints + answeredCount + closingPoints;
    return Math.round((completed / totalPoints) * 100);
  }, [draft.kelasAnak, draft.hubungan, answeredCount, draft.kepuasanKeseluruhan, draft.rekomendasi]);

  const currentDimension =
    draft.step >= 1 && draft.step <= 5 ? SURVEY_DIMENSIONS[draft.step - 1] : null;

  const validateCurrentStep = (targetStep: number): string | null => {
    if (targetStep === 0) {
      if (!draft.kelasAnak) {
        return 'Mohon pilih kelas anak terlebih dahulu pada Bagian B.';
      }
      if (!draft.hubungan) {
        return 'Mohon pilih hubungan dengan peserta didik terlebih dahulu.';
      }
      return null;
    }

    if (targetStep >= 1 && targetStep <= 5) {
      const dim = SURVEY_DIMENSIONS[targetStep - 1];
      const unanswered = dim.questions.filter((q) => !draft.scores[q.key]);
      if (unanswered.length > 0) {
        const nums = unanswered.map((q) => q.no).join(', ');
        return `Mohon lengkapi skor untuk pernyataan nomor ${nums} sebelum melanjutkan.`;
      }
      return null;
    }

    if (targetStep === 6) {
      if (!draft.kepuasanKeseluruhan) {
        return 'Mohon pilih tingkat kepuasan keseluruhan pada Bagian F.1.';
      }
      if (!draft.rekomendasi) {
        return 'Mohon pilih kesediaan merekomendasikan sekolah pada Bagian F.2.';
      }
      return null;
    }

    return null;
  };

  const handleNext = () => {
    const err = validateCurrentStep(draft.step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setDraft((prev) => ({ ...prev, step: Math.min(STEPS.length - 1, prev.step + 1) }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setStepError(null);
    setSubmitError(null);
    setDraft((prev) => ({ ...prev, step: Math.max(0, prev.step - 1) }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpStep = (targetStep: number) => {
    if (targetStep <= draft.step) {
      setStepError(null);
      setDraft((prev) => ({ ...prev, step: targetStep }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    // Validate every intermediate step up to targetStep - 1
    for (let s = 0; s < targetStep; s += 1) {
      const err = validateCurrentStep(s);
      if (err) {
        setDraft((prev) => ({ ...prev, step: s }));
        setStepError(err);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }
    setStepError(null);
    setDraft((prev) => ({ ...prev, step: targetStep }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScoreSelect = (key: ScoreKey, score: LikertScore) => {
    setStepError(null);
    setDraft((prev) => ({
      ...prev,
      scores: {
        ...prev.scores,
        [key]: score,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // Full validation across all steps
    for (let s = 0; s < STEPS.length; s += 1) {
      const err = validateCurrentStep(s);
      if (err) {
        setDraft((prev) => ({ ...prev, step: s }));
        setStepError(err);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    if (!draft.kelasAnak || !draft.hubungan || !draft.kepuasanKeseluruhan || !draft.rekomendasi) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitSurveyResponse({
        namaOrangTua: draft.namaOrangTua,
        kelasAnak: draft.kelasAnak,
        hubungan: draft.hubungan,
        scores: draft.scores as ScoreMap,
        kelebihan: draft.kelebihan,
        perluDiperbaiki: draft.perluDiperbaiki,
        harapan: draft.harapan,
        saranLainnya: draft.saranLainnya,
        kepuasanKeseluruhan: draft.kepuasanKeseluruhan,
        rekomendasi: draft.rekomendasi,
      });

      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setReceipt({
        id: result.id,
        kelasAnak: draft.kelasAnak,
        hubungan: draft.hubungan,
        namaOrangTua: draft.namaOrangTua.trim(),
        submittedAt: new Date(),
      });
      setDraft(INITIAL_DRAFT);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('Submit survey error:', error);
      setSubmitError(
        'Pengiriman survei gagal tersimpan. Pastikan koneksi internet Bapak/Ibu stabil lalu coba kirim kembali.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillAgain = () => {
    setReceipt(null);
    setStepError(null);
    setSubmitError(null);
    setDraft(INITIAL_DRAFT);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!settings.isOpen) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-5">
            <Lock className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-slate-500 mb-2">
            {SCHOOL_INFO.pemerintah} · {SCHOOL_INFO.namaSingkat}
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mb-3">
            Periode Pengisian Survei Tahun 2026 Telah Ditutup
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl mx-auto">
            Terima kasih atas partisipasi Bapak/Ibu Orang Tua/Wali Murid. Pengisian Survei
            Kepuasan Layanan Sekolah saat ini sedang ditutup oleh pihak sekolah untuk tahap
            pengolahan data dan penyusunan rencana tindak lanjut.
          </p>
        </div>
      </div>
    );
  }

  if (receipt) {
    const waText = encodeURIComponent(
      `Yth. Bapak/Ibu Orang Tua/Wali Murid UPT SD Negeri 029 Bentenna,\n\nMohon berkenan mengisi Survei Kepuasan Orang Tua/Wali Murid Tahun 2026 melalui tautan resmi berikut:\n${surveyUrl}\n\nTerima kasih atas kerja sama Bapak/Ibu.`
    );

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-8 sm:p-10">
          <div className="flex items-start gap-4 pb-6 border-b border-slate-100">
            <div className="w-11 h-11 rounded-full bg-emerald-50 text-[#14532D] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">
                {SCHOOL_INFO.namaSingkat} · Tahun {SCHOOL_INFO.tahun}
              </p>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">
                Terima Kasih, Jawaban Survei Anda Telah Tersimpan
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Penilaian, masukan, dan saran yang Bapak/Ibu berikan sangat berarti sebagai bahan
                evaluasi dan peningkatan mutu layanan pendidikan di UPT SD Negeri 029 Bentenna.
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-6 border-b border-slate-100 text-sm">
            <div>
              <dt className="text-xs text-slate-500 mb-1">Responden</dt>
              <dd className="font-semibold text-slate-900">
                {receipt.namaOrangTua || 'Anonim (Tidak dicantumkan)'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 mb-1">Kelas & Hubungan</dt>
              <dd className="font-semibold text-slate-900">
                {receipt.kelasAnak} · {receipt.hubungan}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 mb-1">Waktu Pengiriman</dt>
              <dd className="font-mono text-xs text-slate-800 tabular-nums pt-0.5">
                {receipt.submittedAt.toLocaleString('id-ID', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </dd>
            </div>
          </dl>

          <div className="pt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <a
              href={`https://wa.me/?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#14532D] text-white text-sm font-medium rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" />
              Bagikan ke Grup WhatsApp
            </a>
            <button
              type="button"
              onClick={handleFillAgain}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-slate-700 border border-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Isi Survei untuk Anak Lainnya
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Official Institutional Header */}
      <section className="bg-white border border-[#E2E8E5] rounded-xl p-6 sm:p-8 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wider text-slate-600">
              {SCHOOL_INFO.pemerintah}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#14532D]">
              {SCHOOL_INFO.namaSekolah}
            </h1>
            <p className="text-sm text-slate-600">{SCHOOL_INFO.alamat}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span>Tahun {SCHOOL_INFO.tahun}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">25 Pernyataan</span>
            <span aria-hidden="true">·</span>
            <span>Identitas Opsional</span>
            <span aria-hidden="true">·</span>
            <a
              href={SCHOOL_INFO.pdfAssetPath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#14532D] font-medium hover:underline"
            >
              <FileText className="w-3.5 h-3.5" />
              Unduh PDF Asli
            </a>
          </div>
        </div>

        <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-base sm:text-lg font-semibold text-slate-900">
              Instrumen Survei Kepuasan Orang Tua/Wali Murid terhadap Layanan Sekolah
            </p>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Langkah {draft.step + 1} dari {STEPS.length} · {STEPS[draft.step].sectionCode}:{' '}
              {STEPS[draft.step].shortLabel}
            </p>
          </div>
          <div className="w-full sm:w-56 shrink-0">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
              <span>Progres Pengisian</span>
              <span className="font-mono font-semibold text-[#14532D] tabular-nums">
                {progressPercent}%
              </span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#14532D] transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Step Navigation Bar */}
        <div className="mt-6 pt-5 border-t border-slate-100 overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max">
            {STEPS.map((s) => {
              const isCurrent = draft.step === s.id;
              const isComplete =
                s.id === 0
                  ? Boolean(draft.kelasAnak && draft.hubungan)
                  : s.id >= 1 && s.id <= 5
                  ? SURVEY_DIMENSIONS[s.id - 1].questions.every(
                      (q) => draft.scores[q.key] !== undefined
                    )
                  : Boolean(draft.kepuasanKeseluruhan && draft.rekomendasi);

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleJumpStep(s.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-[#14532D] text-white'
                      : isComplete
                      ? 'bg-emerald-50 text-[#14532D] hover:bg-emerald-100'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="font-mono tabular-nums">{s.id + 1}.</span>
                  <span>{s.shortLabel}</span>
                  {isComplete && !isCurrent && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Validation / Submission Alert */}
      {(stepError || submitError) && (
        <div
          role="alert"
          className="mb-6 bg-red-50 border border-red-200 rounded-xl px-5 py-4 flex items-start gap-3 text-sm text-red-800"
        >
          <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <p>{stepError || submitError}</p>
        </div>
      )}

      {/* Main Survey Card */}
      <form onSubmit={handleSubmit}>
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-6 sm:p-8">
          {/* STEP 0: Bagian A, B, C */}
          {draft.step === 0 && (
            <div className="space-y-10">
              {/* A. Pengantar Survei */}
              <div>
                <h2 className="text-lg font-bold text-[#14532D] mb-4">A. Pengantar Survei</h2>
                <div className="space-y-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed max-w-3xl">
                  <p className="font-medium text-slate-900">Yth. Bapak/Ibu Orang Tua/Wali Murid,</p>
                  <p>
                    Dalam rangka meningkatkan kualitas pelayanan pendidikan di UPT SD Negeri 029
                    Bentenna, kami melaksanakan Survei Kepuasan Orang Tua/Wali Murid Tahun 2026.
                    Survei ini bertujuan memperoleh penilaian, masukan, dan saran terhadap
                    pelayanan sekolah, pelaksanaan pembelajaran, komunikasi, sarana prasarana,
                    serta pembinaan peserta didik.
                  </p>
                  <p>
                    Kami mengharapkan Bapak/Ibu mengisi kuesioner ini secara jujur dan objektif
                    sesuai pengalaman. Jawaban akan digunakan sebagai bahan evaluasi dan perbaikan
                    mutu layanan sekolah. Identitas responden tidak wajib dicantumkan. Terima kasih
                    atas partisipasi dan kerja sama Bapak/Ibu.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-slate-600">
                  <span>{settings.tanggalPengantar}</span>
                  <span className="font-semibold text-slate-900">
                    Kepala UPT SD Negeri 029 Bentenna
                    {settings.namaKepalaSekolah ? ` — ${settings.namaKepalaSekolah}` : ''}
                  </span>
                </div>
              </div>

              {/* B. Identitas Responden */}
              <div className="pt-8 border-t border-slate-200">
                <h2 className="text-lg font-bold text-[#14532D] mb-1.5">
                  B. Identitas Responden
                </h2>
                <p className="text-sm text-slate-500 mb-6">
                  Nama bersifat opsional. Mohon pilih kelas anak dan hubungan Bapak/Ibu dengan
                  peserta didik.
                </p>

                <div className="space-y-6">
                  {/* 1. Nama */}
                  <div>
                    <label
                      htmlFor="nama-orang-tua"
                      className="block text-sm font-semibold text-slate-900 mb-2"
                    >
                      1. Nama orang tua/wali{' '}
                      <span className="font-normal text-slate-500">(boleh dikosongkan)</span>
                    </label>
                    <input
                      id="nama-orang-tua"
                      type="text"
                      maxLength={FIELD_LIMITS.namaOrangTuaMax}
                      value={draft.namaOrangTua}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, namaOrangTua: e.target.value }))
                      }
                      placeholder="Contoh: Ibu Siti Aminah (atau biarkan kosong)"
                      className="w-full max-w-md px-4 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] transition-colors"
                    />
                  </div>

                  {/* 2. Kelas Anak */}
                  <div>
                    <span className="block text-sm font-semibold text-slate-900 mb-2.5">
                      2. Kelas anak <span className="text-red-600">*</span>
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                      {KELAS_OPTIONS.map((kelas) => {
                        const selected = draft.kelasAnak === kelas;
                        return (
                          <button
                            key={kelas}
                            type="button"
                            onClick={() => {
                              setStepError(null);
                              setDraft((prev) => ({ ...prev, kelasAnak: kelas }));
                            }}
                            className={`min-h-[44px] px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                              selected
                                ? 'bg-[#14532D] text-white border-[#14532D]'
                                : 'bg-white text-slate-700 border-slate-300 hover:border-[#14532D] hover:text-[#14532D]'
                            }`}
                          >
                            {kelas}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Hubungan */}
                  <div>
                    <span className="block text-sm font-semibold text-slate-900 mb-2.5">
                      3. Hubungan dengan peserta didik <span className="text-red-600">*</span>
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-lg">
                      {HUBUNGAN_OPTIONS.map((hub) => {
                        const selected = draft.hubungan === hub;
                        return (
                          <button
                            key={hub}
                            type="button"
                            onClick={() => {
                              setStepError(null);
                              setDraft((prev) => ({ ...prev, hubungan: hub }));
                            }}
                            className={`min-h-[44px] px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                              selected
                                ? 'bg-[#14532D] text-white border-[#14532D]'
                                : 'bg-white text-slate-700 border-slate-300 hover:border-[#14532D] hover:text-[#14532D]'
                            }`}
                          >
                            {hub}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* C. Petunjuk Pengisian */}
              <div className="pt-8 border-t border-slate-200">
                <h2 className="text-lg font-bold text-[#14532D] mb-1.5">C. Petunjuk Pengisian</h2>
                <p className="text-sm text-slate-600 mb-4">
                  Pada langkah berikutnya, pilih satu skor (5 hingga 1) yang paling sesuai dengan
                  pengalaman Bapak/Ibu terhadap layanan sekolah:
                </p>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#14532D] text-white">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold w-24">Skor</th>
                        <th className="px-4 py-2.5 font-semibold">Pilihan Jawaban</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {LIKERT_OPTIONS.map((opt) => (
                        <tr key={opt.skor} className="bg-white">
                          <td className="px-4 py-2.5 font-mono font-semibold text-slate-900 tabular-nums">
                            {opt.skor}
                          </td>
                          <td className="px-4 py-2.5 text-slate-700">{opt.label}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STEPS 1..5: Bagian D.1 - D.5 */}
          {currentDimension && (
            <div>
              <div className="pb-6 border-b border-slate-200">
                <p className="text-xs font-medium text-slate-500 mb-1">
                  D. Pernyataan Survei · Aspek {currentDimension.id} dari 5
                </p>
                <h2 className="text-xl font-bold text-[#14532D]">
                  {currentDimension.id}. {currentDimension.title}
                </h2>
                <p className="text-sm text-slate-600 mt-1.5">{currentDimension.description}</p>
              </div>

              {/* Scale legend reminder */}
              <div className="py-3.5 border-b border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Keterangan Skor:</span>
                {LIKERT_OPTIONS.map((opt) => (
                  <span key={opt.skor} className="tabular-nums">
                    <strong className="font-mono text-slate-800">{opt.skor}</strong> = {opt.label}
                  </span>
                ))}
              </div>

              <div className="divide-y divide-slate-200">
                {currentDimension.questions.map((question) => {
                  const selectedScore = draft.scores[question.key];
                  return (
                    <fieldset key={question.key} className="py-6">
                      <legend className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed mb-4 flex items-start gap-3">
                        <span className="font-mono text-xs font-semibold text-[#14532D] pt-1 tabular-nums shrink-0 w-6">
                          {String(question.no).padStart(2, '0')}.
                        </span>
                        <span>{question.text}</span>
                      </legend>

                      <div className="grid grid-cols-5 gap-2 sm:gap-3 pl-0 sm:pl-9">
                        {LIKERT_OPTIONS.map((opt) => {
                          const active = selectedScore === opt.skor;
                          return (
                            <button
                              key={opt.skor}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handleScoreSelect(question.key, opt.skor as LikertScore)}
                              className={`min-h-[54px] px-2 py-2.5 rounded-lg border text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                                active
                                  ? 'bg-[#14532D] text-white border-[#14532D]'
                                  : 'bg-white text-slate-700 border-slate-300 hover:border-[#14532D] hover:bg-emerald-50/40'
                              }`}
                            >
                              <span className="font-mono text-base font-bold tabular-nums leading-none">
                                {opt.skor}
                              </span>
                              <span
                                className={`text-[11px] leading-tight mt-1 ${
                                  active ? 'text-emerald-100' : 'text-slate-500'
                                }`}
                              >
                                {opt.shortLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 6: Bagian E & F */}
          {draft.step === 6 && (
            <div className="space-y-10">
              {/* E. Pertanyaan Terbuka */}
              <div>
                <h2 className="text-lg font-bold text-[#14532D] mb-1.5">E. Pertanyaan Terbuka</h2>
                <p className="text-sm text-slate-500 mb-6">
                  Tuliskan masukan Bapak/Ibu secara jujur (opsional, namun sangat membantu perbaikan
                  layanan sekolah).
                </p>

                <div className="space-y-6">
                  {OPEN_QUESTIONS.map((item) => {
                    const value = draft[item.key];
                    return (
                      <div key={item.key}>
                        <label
                          htmlFor={`open-${item.key}`}
                          className="block text-sm font-semibold text-slate-900 mb-2 leading-relaxed"
                        >
                          {item.no}. {item.label}
                        </label>
                        <textarea
                          id={`open-${item.key}`}
                          rows={3}
                          maxLength={FIELD_LIMITS.openAnswerMax}
                          value={value}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, [item.key]: e.target.value }))
                          }
                          placeholder={item.placeholder}
                          className="w-full px-4 py-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] transition-colors resize-y"
                        />
                        <div className="flex justify-end mt-1">
                          <span className="text-xs font-mono text-slate-400 tabular-nums">
                            {value.length} / {FIELD_LIMITS.openAnswerMax}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* F. Penilaian Umum */}
              <div className="pt-8 border-t border-slate-200 space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-[#14532D] mb-1.5">F. Penilaian Umum</h2>
                  <p className="text-sm text-slate-500">
                    Mohon berikan penilaian menyeluruh sebelum mengirim jawaban survei.
                  </p>
                </div>

                {/* F.1 */}
                <div>
                  <span className="block text-sm font-semibold text-slate-900 mb-3">
                    1. Secara keseluruhan, bagaimana tingkat kepuasan Bapak/Ibu terhadap pelayanan
                    UPT SD Negeri 029 Bentenna? <span className="text-red-600">*</span>
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {KEPUASAN_UMUM_OPTIONS.map((opt) => {
                      const active = draft.kepuasanKeseluruhan === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setStepError(null);
                            setDraft((prev) => ({ ...prev, kepuasanKeseluruhan: opt }));
                          }}
                          className={`min-h-[44px] px-3 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#14532D] text-white border-[#14532D]'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-[#14532D] hover:text-[#14532D]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* F.2 */}
                <div>
                  <span className="block text-sm font-semibold text-slate-900 mb-3">
                    2. Apakah Bapak/Ibu bersedia merekomendasikan UPT SD Negeri 029 Bentenna kepada
                    masyarakat sebagai tempat pendidikan anak?{' '}
                    <span className="text-red-600">*</span>
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-lg">
                    {REKOMENDASI_OPTIONS.map((opt) => {
                      const active = draft.rekomendasi === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setStepError(null);
                            setDraft((prev) => ({ ...prev, rekomendasi: opt }));
                          }}
                          className={`min-h-[44px] px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#14532D] text-white border-[#14532D]'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-[#14532D] hover:text-[#14532D]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step Action Footer */}
          <div className="mt-10 pt-6 border-t border-slate-200 flex items-center justify-between gap-4">
            {draft.step > 0 ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                Sebelumnya
              </button>
            ) : (
              <button
                type="button"
                onClick={onNavigateShare}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#14532D] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" />
                Bagikan Tautan Ini
              </button>
            )}

            {draft.step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors cursor-pointer whitespace-nowrap"
              >
                Lanjut
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? 'Mengirim Jawaban...' : 'Kirim Jawaban Survei'}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};
