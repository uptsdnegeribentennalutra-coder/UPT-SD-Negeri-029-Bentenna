import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  Check,
  Download,
  Edit3,
  LogIn,
  LogOut,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  FOLLOW_UP_STATUS_OPTIONS,
  FollowUpStatus,
  formatIndonesianNumber,
  HUBUNGAN_OPTIONS,
  HubunganOption,
  INDEX_CATEGORIES,
  KELAS_OPTIONS,
  KelasOption,
  SCHOOL_INFO,
  SURVEY_DIMENSIONS,
} from '../data/surveyInstrument';
import { auth, googleProvider } from '../lib/firebase';
import {
  buildResponsesCsv,
  checkIsAdmin,
  computeSurveyAnalytics,
  createFollowUpPlan,
  deleteFollowUpPlan,
  deleteSurveyResponse,
  fetchFollowUpPlans,
  fetchSurveyResponses,
  FollowUpPlanInput,
  FollowUpPlanRecord,
  saveSurveySettings,
  SurveyResponseRecord,
  SurveySettingsData,
  updateFollowUpPlan,
} from '../lib/surveyService';

type AdminTab = 'ringkasan' | 'masukan' | 'tindak_lanjut' | 'pengaturan';

interface AdminDashboardViewProps {
  user: User | null;
  authReady: boolean;
  settings: SurveySettingsData;
  onSettingsUpdated: (next: SurveySettingsData) => void;
}

const EMPTY_PLAN_FORM: FollowUpPlanInput = {
  aspek: '',
  rencana: '',
  penanggungJawab: '',
  waktu: '',
  status: 'Direncanakan',
};

function getCategoryTextColor(tone: string): string {
  switch (tone) {
    case 'emerald':
      return 'text-[#14532D]';
    case 'green':
      return 'text-emerald-700';
    case 'amber':
      return 'text-amber-700';
    case 'orange':
      return 'text-orange-700';
    default:
      return 'text-red-700';
  }
}

function getBarColor(indeks: number): string {
  if (indeks >= 88) return '#14532D';
  if (indeks >= 76) return '#15803D';
  if (indeks >= 64) return '#D97706';
  if (indeks >= 52) return '#EA580C';
  return '#DC2626';
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  user,
  authReady,
  settings,
  onSettingsUpdated,
}) => {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('ringkasan');
  const [responses, setResponses] = useState<SurveyResponseRecord[]>([]);
  const [plans, setPlans] = useState<FollowUpPlanRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Filters
  const [filterKelas, setFilterKelas] = useState<KelasOption | 'ALL'>('ALL');
  const [filterHubungan, setFilterHubungan] = useState<HubunganOption | 'ALL'>('ALL');
  const [filterDimension, setFilterDimension] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteRespId, setConfirmDeleteRespId] = useState<string | null>(null);

  // Follow-up plan form state
  const [planForm, setPlanForm] = useState<FollowUpPlanInput>(EMPTY_PLAN_FORM);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planFeedback, setPlanFeedback] = useState<string | null>(null);
  const [confirmDeletePlanId, setConfirmDeletePlanId] = useState<string | null>(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<SurveySettingsData>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  // Verify admin privileges once auth is ready
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setIsAdmin(false);
      return;
    }
    let active = true;
    setIsAdmin(null);
    checkIsAdmin(user.uid, user.email).then((allowed) => {
      if (active) setIsAdmin(allowed);
    });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  const loadDashboardData = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [respList, planList] = await Promise.all([
        fetchSurveyResponses(),
        fetchFollowUpPlans(),
      ]);
      setResponses(respList);
      setPlans(planList);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setDataError(
        'Gagal memuat data rekapitulasi dari Firestore. Pastikan koneksi internet aktif dan Anda memiliki hak akses admin.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void loadDashboardData();
    }
  }, [authReady, user, isAdmin, loadDashboardData]);

  const filteredResponses = useMemo(() => {
    return responses.filter((r) => {
      if (filterKelas !== 'ALL' && r.kelasAnak !== filterKelas) return false;
      if (filterHubungan !== 'ALL' && r.hubungan !== filterHubungan) return false;
      return true;
    });
  }, [responses, filterKelas, filterHubungan]);

  const searchedResponses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return filteredResponses;
    return filteredResponses.filter((r) => {
      const haystack = [
        r.namaOrangTua,
        r.kelasAnak,
        r.hubungan,
        r.kelebihan,
        r.perluDiperbaiki,
        r.harapan,
        r.saranLainnya,
        r.kepuasanKeseluruhan,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [filteredResponses, searchQuery]);

  const analytics = useMemo(
    () => computeSurveyAnalytics(filteredResponses),
    [filteredResponses]
  );

  const visibleQuestions = useMemo(() => {
    if (filterDimension === 'ALL') return analytics.questionMetrics;
    return analytics.questionMetrics.filter((q) => q.dimensionId === filterDimension);
  }, [analytics.questionMetrics, filterDimension]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google sign in error:', error);
      setAuthError(
        'Gagal masuk dengan Google. Pastikan pop-up browser diizinkan lalu coba kembali.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setResponses([]);
    setPlans([]);
  };

  const handleDownloadCsv = () => {
    const csv = buildResponsesCsv(filteredResponses);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rekap_Survei_SDN029_Bentenna_2026.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDeleteResponse = async (id: string) => {
    try {
      await deleteSurveyResponse(id);
      setResponses((prev) => prev.filter((r) => r.id !== id));
      setConfirmDeleteRespId(null);
    } catch (error) {
      console.error('Delete response error:', error);
      setDataError('Gagal menghapus data responden.');
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !planForm.aspek.trim() ||
      !planForm.rencana.trim() ||
      !planForm.penanggungJawab.trim() ||
      !planForm.waktu.trim()
    ) {
      setPlanFeedback('Mohon lengkapi seluruh kolom rencana tindak lanjut.');
      return;
    }

    setSavingPlan(true);
    setPlanFeedback(null);
    try {
      if (editingPlanId) {
        await updateFollowUpPlan(editingPlanId, planForm);
        setPlanFeedback('Rencana tindak lanjut berhasil diperbarui.');
      } else {
        await createFollowUpPlan(planForm);
        setPlanFeedback('Rencana tindak lanjut baru berhasil disimpan.');
      }
      setPlanForm(EMPTY_PLAN_FORM);
      setEditingPlanId(null);
      const refreshed = await fetchFollowUpPlans();
      setPlans(refreshed);
    } catch (error) {
      console.error('Save plan error:', error);
      setPlanFeedback('Gagal menyimpan rencana tindak lanjut.');
    } finally {
      setSavingPlan(false);
    }
  };

  const handleStartEditPlan = (plan: FollowUpPlanRecord) => {
    setEditingPlanId(plan.id);
    setPlanForm({
      aspek: plan.aspek,
      rencana: plan.rencana,
      penanggungJawab: plan.penanggungJawab,
      waktu: plan.waktu,
      status: plan.status,
    });
    setPlanFeedback(null);
  };

  const handleDeletePlan = async (planId: string) => {
    try {
      await deleteFollowUpPlan(planId);
      setPlans((prev) => prev.filter((p) => p.id !== planId));
      setConfirmDeletePlanId(null);
    } catch (error) {
      console.error('Delete plan error:', error);
      setPlanFeedback('Gagal menghapus rencana tindak lanjut.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSaved(false);
    try {
      await saveSurveySettings(settingsForm);
      onSettingsUpdated(settingsForm);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
    } catch (error) {
      console.error('Save settings error:', error);
      setDataError('Gagal menyimpan pengaturan survei.');
    } finally {
      setSavingSettings(false);
    }
  };

  // --- Auth Loading State ---
  if (!authReady || (user && isAdmin === null)) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-10 text-center">
          <p className="text-sm text-slate-600">Memeriksa sesi autentikasi admin sekolah...</p>
        </div>
      </div>
    );
  }

  // --- Unauthenticated Gate ---
  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-8 sm:p-10">
          <div className="w-11 h-11 rounded-lg bg-emerald-50 text-[#14532D] flex items-center justify-center mb-5">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <p className="text-xs text-slate-500 mb-1">
            {SCHOOL_INFO.namaSingkat} · Akses Khusus Pihak Sekolah
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Dasbor Rekapitulasi & Evaluasi Survei
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            Untuk menjaga kerahasiaan jawaban dan masukan orang tua/wali murid, hasil survei,
            perhitungan Indeks Kepuasan, dan penyusunan Rencana Tindak Lanjut hanya dapat diakses
            oleh akun admin sekolah resmi.
          </p>

          {authError && (
            <div className="mb-5 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 bg-[#14532D] text-white text-sm font-semibold rounded-lg hover:bg-[#166534] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'Membuka Masuk Google...' : 'Masuk dengan Akun Google Sekolah'}
          </button>

          <p className="mt-4 text-xs text-slate-500">
            Akun admin terdaftar:{' '}
            <span className="font-mono text-slate-700">{SCHOOL_INFO.bootstrappedAdminEmail}</span>
          </p>
        </div>
      </div>
    );
  }

  // --- Signed In But Not Authorized Admin ---
  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-8 sm:p-10">
          <div className="flex items-center gap-2.5 text-amber-700 mb-4">
            <AlertCircle className="w-5 h-5" />
            <h1 className="text-xl font-bold text-slate-900">Akses Terbatas untuk Admin Sekolah</h1>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            Anda masuk sebagai <span className="font-mono text-slate-900">{user.email}</span>.
            Akun ini tidak terdaftar sebagai admin UPT SD Negeri 029 Bentenna. Silakan keluar dan
            masuk menggunakan akun resmi sekolah{' '}
            <span className="font-mono text-slate-900">{SCHOOL_INFO.bootstrappedAdminEmail}</span>.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Keluar dan Ganti Akun
          </button>
        </div>
      </div>
    );
  }

  // --- Authorized Admin Dashboard ---
  const lowestDim = [...analytics.dimensionMetrics].sort((a, b) => a.indeks - b.indeks)[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
        <div>
          <p className="text-xs text-slate-500 mb-1">
            {SCHOOL_INFO.pemerintah} · {SCHOOL_INFO.namaSingkat} · Admin ({user.email})
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Rekapitulasi & Evaluasi Survei Kepuasan {SCHOOL_INFO.tahun}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => void loadDashboardData()}
            disabled={loadingData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={filteredResponses.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Laporan
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-red-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </div>

      {/* Sub-navigation & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 no-print">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
          {(
            [
              { id: 'ringkasan', label: 'Ringkasan & Indeks' },
              { id: 'masukan', label: `Masukan & Responden (${filteredResponses.length})` },
              { id: 'tindak_lanjut', label: `Rencana Tindak Lanjut (${plans.length})` },
              { id: 'pengaturan', label: 'Pengaturan Survei' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {(activeTab === 'ringkasan' || activeTab === 'masukan') && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter kelas anak"
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value as KelasOption | 'ALL')}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
            >
              <option value="ALL">Semua Kelas (1–6)</option>
              {KELAS_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter hubungan responden"
              value={filterHubungan}
              onChange={(e) => setFilterHubungan(e.target.value as HubunganOption | 'ALL')}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
            >
              <option value="ALL">Semua Hubungan</option>
              {HUBUNGAN_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {dataError && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-xl px-5 py-4 text-sm text-red-800 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{dataError}</span>
        </div>
      )}

      {/* TAB 1: RINGKASAN & INDEKS */}
      {activeTab === 'ringkasan' && (
        <div className="space-y-6">
          {loadingData && responses.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-[#E2E8E5] rounded-xl p-6 h-32 animate-pulse"
                />
              ))}
            </div>
          ) : filteredResponses.length === 0 ? (
            <div className="bg-white border border-[#E2E8E5] rounded-xl p-10 text-center">
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                Belum Ada Data Responden
                {filterKelas !== 'ALL' || filterHubungan !== 'ALL'
                  ? ' untuk Filter yang Dipilih'
                  : ''}
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                Bagikan tautan resmi survei kepada orang tua/wali murid melalui menu{' '}
                <strong>Bagikan Link</strong>. Setiap jawaban yang masuk akan otomatis dihitung
                berdasarkan rumus Indeks Kepuasan pada Bagian G.
              </p>
            </div>
          ) : (
            <>
              {/* 4-Column KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                  <p className="text-xs text-slate-500 mb-1">Indeks Kepuasan Sekolah</p>
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-3xl font-bold font-mono text-slate-900 tabular-nums">
                      {formatIndonesianNumber(analytics.indeksKeseluruhan)}
                    </span>
                    <span
                      className={`text-sm font-semibold ${getCategoryTextColor(
                        analytics.kategoriKeseluruhan.tone
                      )}`}
                    >
                      {analytics.kategoriKeseluruhan.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                    {analytics.totalSkorDiperoleh.toLocaleString('id-ID')} ÷{' '}
                    {analytics.totalSkorMaksimal.toLocaleString('id-ID')} × 100
                  </p>
                </div>

                <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                  <p className="text-xs text-slate-500 mb-1">Total Responden</p>
                  <p className="text-3xl font-bold font-mono text-slate-900 tabular-nums">
                    {analytics.totalResponden}
                  </p>
                  <p className="text-xs text-slate-500 mt-2 tabular-nums">
                    {analytics.byHubungan
                      .map((h) => `${h.hubungan}: ${h.count}`)
                      .join(' · ')}
                  </p>
                </div>

                <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                  <p className="text-xs text-slate-500 mb-1">Bersedia Merekomendasikan</p>
                  <p className="text-3xl font-bold font-mono text-[#14532D] tabular-nums">
                    {formatIndonesianNumber(analytics.rekomendasiYaPct, 1)}%
                  </p>
                  <p className="text-xs text-slate-500 mt-2 tabular-nums">
                    {analytics.byRekomendasi
                      .map((r) => `${r.label}: ${r.count}`)
                      .join(' · ')}
                  </p>
                </div>

                <div className="bg-white border border-[#E2E8E5] rounded-xl p-5">
                  <p className="text-xs text-slate-500 mb-1">Aspek Prioritas Peningkatan</p>
                  <p className="text-base font-bold text-slate-900 leading-snug mt-0.5 line-clamp-2">
                    {lowestDim?.shortTitle ?? '-'}
                  </p>
                  <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                    Indeks: {lowestDim ? formatIndonesianNumber(lowestDim.indeks) : '0,00'} (
                    {lowestDim?.category.label})
                  </p>
                </div>
              </div>

              {/* Charts & Pedoman Pengolahan Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Bar Chart per 5 Aspects */}
                <section className="lg:col-span-7 bg-white border border-[#E2E8E5] rounded-xl p-6">
                  <div className="mb-5">
                    <h2 className="text-base font-bold text-slate-900">
                      Indeks Kepuasan per Aspek Layanan (5 Dimensi)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Skala 20–100 berdasarkan rumus Bagian G untuk setiap aspek pernyataan survei.
                    </p>
                  </div>

                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analytics.dimensionMetrics.map((d) => ({
                          name: d.shortTitle,
                          indeks: Number(d.indeks.toFixed(2)),
                          kategori: d.category.label,
                        }))}
                        layout="vertical"
                        margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                        <XAxis
                          type="number"
                          domain={[0, 100]}
                          tick={{ fontSize: 11, fill: '#64748B' }}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={155}
                          tick={{ fontSize: 12, fill: '#0F172A' }}
                        />
                        <Tooltip
                          formatter={(value: unknown) => [
                            `${formatIndonesianNumber(Number(value))}`,
                            'Indeks Kepuasan',
                          ]}
                          contentStyle={{
                            borderRadius: '8px',
                            border: '1px solid #E2E8E5',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="indeks" radius={[0, 6, 6, 0]} barSize={26}>
                          {analytics.dimensionMetrics.map((entry) => (
                            <Cell key={entry.id} fill={getBarColor(entry.indeks)} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Pedoman Pengolahan Hasil Survei (Bagian G) */}
                <section className="lg:col-span-5 bg-white border border-[#E2E8E5] rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 mb-1">
                      G. Pedoman Pengolahan Hasil Survei
                    </h2>
                    <p className="text-xs text-slate-600 font-mono bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 my-3">
                      Indeks = (Total Skor Diperoleh ÷ Total Skor Maksimal) × 100
                    </p>

                    <table className="w-full text-xs text-left border border-slate-200">
                      <thead className="bg-[#14532D] text-white">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Nilai Indeks</th>
                          <th className="px-3 py-2 font-semibold">Kategori</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {INDEX_CATEGORIES.map((cat) => {
                          const isCurrent = analytics.kategoriKeseluruhan.label === cat.label;
                          return (
                            <tr
                              key={cat.label}
                              className={isCurrent ? 'bg-emerald-50/70 font-semibold' : 'bg-white'}
                            >
                              <td className="px-3 py-2 font-mono tabular-nums text-slate-800">
                                {cat.rangeText}
                              </td>
                              <td className={`px-3 py-2 ${getCategoryTextColor(cat.tone)}`}>
                                {cat.label}
                                {isCurrent ? ' (Posisi Saat Ini)' : ''}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed mt-4">
                    Catatan: Kategori tersebut merupakan pedoman internal yang diusulkan untuk
                    evaluasi sekolah, bukan standar penilaian nasional.
                  </p>
                </section>
              </div>

              {/* Partisipasi per Kelas + Penilaian Umum */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white border border-[#E2E8E5] rounded-xl p-6">
                  <h2 className="text-base font-bold text-slate-900 mb-4">
                    Sebaran Responden & Indeks per Kelas
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="border-b border-slate-200 text-xs text-slate-500">
                        <tr>
                          <th className="py-2 font-medium">Kelas Anak</th>
                          <th className="py-2 font-medium text-right">Responden</th>
                          <th className="py-2 font-medium text-right">Indeks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {analytics.byKelas.map((row) => (
                          <tr key={row.kelas}>
                            <td className="py-2.5 font-medium text-slate-800">{row.kelas}</td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                              {row.count}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                              {row.count > 0 ? formatIndonesianNumber(row.indeks) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="bg-white border border-[#E2E8E5] rounded-xl p-6">
                  <h2 className="text-base font-bold text-slate-900 mb-4">
                    Penilaian Umum (Bagian F.1 & F.2)
                  </h2>
                  <div className="space-y-3">
                    {analytics.byKepuasanUmum.map((item) => (
                      <div key={item.label}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-medium text-slate-700">{item.label}</span>
                          <span className="font-mono tabular-nums text-slate-600">
                            {item.count} responden ({formatIndonesianNumber(item.pct, 1)}%)
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#14532D]"
                            style={{ width: `${item.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* 25 Pernyataan Detail Table */}
              <section className="bg-white border border-[#E2E8E5] rounded-xl overflow-hidden">
                <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Rincian Skor per Pernyataan Survei (25 Butir)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Gunakan skor terendah sebagai dasar penyusunan Rencana Tindak Lanjut (Bagian H).
                    </p>
                  </div>
                  <select
                    aria-label="Filter aspek pernyataan"
                    value={filterDimension}
                    onChange={(e) =>
                      setFilterDimension(
                        e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                      )
                    }
                    className="no-print px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
                  >
                    <option value="ALL">Semua Aspek (1–5)</option>
                    {SURVEY_DIMENSIONS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.id}. {d.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold w-12">No</th>
                        <th className="px-4 py-3 font-semibold">Pernyataan</th>
                        <th className="px-3 py-3 font-semibold text-right">Skor 5</th>
                        <th className="px-3 py-3 font-semibold text-right">Skor 4</th>
                        <th className="px-3 py-3 font-semibold text-right">Skor 3</th>
                        <th className="px-3 py-3 font-semibold text-right">Skor 2</th>
                        <th className="px-3 py-3 font-semibold text-right">Skor 1</th>
                        <th className="px-4 py-3 font-semibold text-right">Rata-rata</th>
                        <th className="px-4 py-3 font-semibold text-right">Indeks</th>
                        <th className="px-4 py-3 font-semibold">Kategori</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleQuestions.map((q) => (
                        <tr key={q.key} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">
                            {String(q.no).padStart(2, '0')}
                          </td>
                          <td className="px-4 py-3 text-slate-800">
                            <p className="leading-snug">{q.text}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {q.dimensionShortTitle}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                            {q.distribution[5]}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                            {q.distribution[4]}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                            {q.distribution[3]}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                            {q.distribution[2]}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                            {q.distribution[1]}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                            {formatIndonesianNumber(q.avgScore)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {formatIndonesianNumber(q.indeks)}
                          </td>
                          <td
                            className={`px-4 py-3 text-xs font-semibold whitespace-nowrap ${getCategoryTextColor(
                              q.category.tone
                            )}`}
                          >
                            {q.category.label}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 2: MASUKAN & RESPONDEN */}
      {activeTab === 'masukan' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E2E8E5] rounded-xl p-4 flex items-center gap-3 no-print">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama responden, kelas, kelebihan, masukan perbaikan, atau harapan..."
              className="w-full text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {searchedResponses.length === 0 ? (
            <div className="bg-white border border-[#E2E8E5] rounded-xl p-10 text-center text-sm text-slate-500">
              Tidak ada data responden yang sesuai dengan filter atau pencarian.
            </div>
          ) : (
            <div className="space-y-4">
              {searchedResponses.map((r) => (
                <article
                  key={r.id}
                  className="bg-white border border-[#E2E8E5] rounded-xl p-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {r.namaOrangTua || 'Responden Anonim'}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {r.kelasAnak} · {r.hubungan} ·{' '}
                        {r.createdAt.toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xs text-slate-500">
                          Indeks{' '}
                          <span className="font-mono font-bold text-slate-900 tabular-nums">
                            {formatIndonesianNumber(r.indeksResponden)}
                          </span>{' '}
                          · {r.kepuasanKeseluruhan} · Rekomendasi: {r.rekomendasi}
                        </p>
                      </div>

                      {confirmDeleteRespId === r.id ? (
                        <div className="flex items-center gap-1.5 no-print">
                          <button
                            type="button"
                            onClick={() => void handleDeleteResponse(r.id)}
                            className="px-2.5 py-1 text-xs font-medium bg-red-700 text-white rounded hover:bg-red-800 cursor-pointer"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRespId(null)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-600 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRespId(r.id)}
                          aria-label="Hapus respon"
                          className="no-print text-slate-400 hover:text-red-700 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 text-xs sm:text-sm">
                    <div>
                      <p className="font-semibold text-slate-700 mb-1">
                        1. Kelebihan / Hal Positif
                      </p>
                      <p className="text-slate-600 leading-relaxed">
                        {r.kelebihan || <span className="text-slate-400 italic">Tidak diisi</span>}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-700 mb-1">
                        2. Hal yang Perlu Diperbaiki
                      </p>
                      <p className="text-slate-600 leading-relaxed">
                        {r.perluDiperbaiki || (
                          <span className="text-slate-400 italic">Tidak diisi</span>
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-700 mb-1">
                        3. Harapan Tahun Mendatang
                      </p>
                      <p className="text-slate-600 leading-relaxed">
                        {r.harapan || <span className="text-slate-400 italic">Tidak diisi</span>}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-700 mb-1">4. Saran Lainnya</p>
                      <p className="text-slate-600 leading-relaxed">
                        {r.saranLainnya || (
                          <span className="text-slate-400 italic">Tidak diisi</span>
                        )}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: H. RENCANA TINDAK LANJUT */}
      {activeTab === 'tindak_lanjut' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Tambah / Edit */}
          <section className="lg:col-span-5 bg-white border border-[#E2E8E5] rounded-xl p-6 no-print">
            <h2 className="text-base font-bold text-slate-900 mb-1">
              {editingPlanId ? 'Edit Rencana Tindak Lanjut' : 'Tambah Rencana Tindak Lanjut'}
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Bagian H — Susun langkah perbaikan berdasarkan temuan survei kepuasan orang tua.
            </p>

            {/* Quick Suggestion from Lowest Scoring Statements */}
            {analytics.totalResponden > 0 && analytics.lowestQuestions.length > 0 && !editingPlanId && (
              <div className="mb-5 pb-4 border-b border-slate-100">
                <p className="text-xs font-medium text-slate-600 mb-2">
                  Butir dengan skor terendah (klik untuk mengisi aspek):
                </p>
                <div className="space-y-1.5">
                  {analytics.lowestQuestions.map((q) => (
                    <button
                      key={q.key}
                      type="button"
                      onClick={() =>
                        setPlanForm((prev) => ({
                          ...prev,
                          aspek: `${q.dimensionShortTitle}: ${q.text}`.slice(
                            0,
                            FIELD_LIMITS.aspekMax
                          ),
                        }))
                      }
                      className="w-full text-left px-3 py-2 text-xs bg-slate-50 hover:bg-emerald-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      <span className="font-mono font-semibold text-amber-700 tabular-nums mr-1.5">
                        {formatIndonesianNumber(q.indeks)}
                      </span>
                      <span className="text-slate-700">{q.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSavePlan} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Aspek yang perlu ditingkatkan *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.aspekMax}
                  value={planForm.aspek}
                  onChange={(e) => setPlanForm((p) => ({ ...p, aspek: e.target.value }))}
                  placeholder="Contoh: Kebersihan sanitasi dan toilet sekolah"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Rencana tindak lanjut *
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={FIELD_LIMITS.rencanaMax}
                  value={planForm.rencana}
                  onChange={(e) => setPlanForm((p) => ({ ...p, rencana: e.target.value }))}
                  placeholder="Contoh: Jadwal pembersihan harian toilet dan pengecekan ketersediaan air bersih setiap pagi."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Penanggung jawab *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.penanggungJawabMax}
                    value={planForm.penanggungJawab}
                    onChange={(e) =>
                      setPlanForm((p) => ({ ...p, penanggungJawab: e.target.value }))
                    }
                    placeholder="Contoh: Wakasek Sarpras"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Waktu pelaksanaan *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.waktuMax}
                    value={planForm.waktu}
                    onChange={(e) => setPlanForm((p) => ({ ...p, waktu: e.target.value }))}
                    placeholder="Contoh: Januari–Maret 2027"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1.5">Status</label>
                <select
                  value={planForm.status}
                  onChange={(e) =>
                    setPlanForm((p) => ({ ...p, status: e.target.value as FollowUpStatus }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#14532D]"
                >
                  {FOLLOW_UP_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {planFeedback && (
                <p className="text-xs text-[#14532D] font-medium">{planFeedback}</p>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#14532D] text-white text-sm font-medium rounded-lg hover:bg-[#166534] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  {savingPlan
                    ? 'Menyimpan...'
                    : editingPlanId
                    ? 'Simpan Perubahan'
                    : 'Simpan Rencana'}
                </button>
                {editingPlanId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPlanId(null);
                      setPlanForm(EMPTY_PLAN_FORM);
                    }}
                    className="px-4 py-2.5 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Table of Follow-Up Plans */}
          <section className="lg:col-span-7 bg-white border border-[#E2E8E5] rounded-xl overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">
                H. Matriks Rencana Tindak Lanjut Sekolah
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daftar rencana perbaikan mutu layanan pendidikan UPT SD Negeri 029 Bentenna.
              </p>
            </div>

            {plans.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Belum ada rencana tindak lanjut yang dicatat. Tambahkan item pertama melalui
                formulir di samping.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead className="bg-[#14532D] text-white text-xs">
                    <tr>
                      <th className="px-4 py-3 font-semibold w-10">No</th>
                      <th className="px-4 py-3 font-semibold">Aspek & Rencana Tindak Lanjut</th>
                      <th className="px-4 py-3 font-semibold">Penanggung Jawab</th>
                      <th className="px-4 py-3 font-semibold">Waktu</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right no-print">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {plans.map((plan, index) => (
                      <tr key={plan.id} className="bg-white align-top">
                        <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">
                          {index + 1}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{plan.aspek}</p>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            {plan.rencana}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{plan.penanggungJawab}</td>
                        <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{plan.waktu}</td>
                        <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap text-slate-800">
                          {plan.status}
                        </td>
                        <td className="px-4 py-3 text-right no-print">
                          {confirmDeletePlanId === plan.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDeletePlan(plan.id)}
                                className="px-2 py-1 text-xs bg-red-700 text-white rounded cursor-pointer"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePlanId(null)}
                                className="px-2 py-1 text-xs border border-slate-300 rounded cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleStartEditPlan(plan)}
                                aria-label="Edit rencana"
                                className="text-slate-500 hover:text-[#14532D] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePlanId(plan.id)}
                                aria-label="Hapus rencana"
                                className="text-slate-400 hover:text-red-700 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: PENGATURAN SURVEI */}
      {activeTab === 'pengaturan' && (
        <section className="max-w-2xl bg-white border border-[#E2E8E5] rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[#14532D] mb-1">
            <Settings className="w-4 h-4" />
            <h2 className="text-base font-bold text-slate-900">
              Pengaturan Formulir & Kop Pengantar Survei
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mb-6">
            Perubahan di sini langsung berlaku pada halaman survei yang dibuka oleh orang tua/wali
            murid.
          </p>

          <form onSubmit={handleSaveSettings} className="space-y-5">
            <div className="flex items-center justify-between gap-4 py-4 px-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div>
                <p className="text-sm font-semibold text-slate-900">Status Pengisian Survei</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {settingsForm.isOpen
                    ? 'Aktif — Orang tua/wali murid dapat membuka tautan dan mengirim jawaban.'
                    : 'Ditutup — Formulir survei tidak menerima pengiriman jawaban baru.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settingsForm.isOpen}
                onClick={() =>
                  setSettingsForm((prev) => ({ ...prev, isOpen: !prev.isOpen }))
                }
                className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  settingsForm.isOpen
                    ? 'bg-[#14532D] text-white border-[#14532D]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {settingsForm.isOpen ? 'Survei Dibuka' : 'Survei Ditutup'}
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Tanggal & Tempat Pengantar
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.tanggalPengantarMax}
                value={settingsForm.tanggalPengantar}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, tanggalPengantar: e.target.value }))
                }
                placeholder="Bentenna, Desember 2026"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Nama Kepala UPT SD Negeri 029 Bentenna (opsional)
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.namaKepalaSekolahMax}
                value={settingsForm.namaKepalaSekolah}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, namaKepalaSekolah: e.target.value }))
                }
                placeholder="Nama lengkap beserta gelar"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                NIP Kepala Sekolah (opsional)
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.nipKepalaSekolahMax}
                value={settingsForm.nipKepalaSekolah}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, nipKepalaSekolah: e.target.value }))
                }
                placeholder="Contoh: 19780101 200501 1 001"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14532D] text-white text-sm font-medium rounded-lg hover:bg-[#166534] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
              {settingsSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D]">
                  <Check className="w-4 h-4" />
                  Pengaturan tersimpan
                </span>
              )}
            </div>
          </form>
        </section>
      )}
    </div>
  );
};
