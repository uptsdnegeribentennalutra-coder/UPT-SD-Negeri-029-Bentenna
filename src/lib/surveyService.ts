import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  ALL_QUESTIONS,
  FIELD_LIMITS,
  FollowUpStatus,
  getIndexCategory,
  HubunganOption,
  IndexCategory,
  KelasOption,
  KepuasanUmumOption,
  LikertScore,
  RekomendasiOption,
  SCHOOL_INFO,
  ScoreKey,
  SURVEY_DIMENSIONS,
} from '../data/surveyInstrument';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export type ScoreMap = Record<ScoreKey, LikertScore>;

export interface SurveyResponseInput {
  namaOrangTua: string;
  kelasAnak: KelasOption;
  hubungan: HubunganOption;
  scores: ScoreMap;
  kelebihan: string;
  perluDiperbaiki: string;
  harapan: string;
  saranLainnya: string;
  kepuasanKeseluruhan: KepuasanUmumOption;
  rekomendasi: RekomendasiOption;
}

export interface SurveyResponseRecord extends SurveyResponseInput {
  id: string;
  totalSkor: number;
  indeksResponden: number;
  createdAt: Date;
}

export interface FollowUpPlanInput {
  aspek: string;
  rencana: string;
  penanggungJawab: string;
  waktu: string;
  status: FollowUpStatus;
}

export interface FollowUpPlanRecord extends FollowUpPlanInput {
  id: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SurveySettingsData {
  isOpen: boolean;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  tanggalPengantar: string;
}

export const DEFAULT_SURVEY_SETTINGS: SurveySettingsData = {
  isOpen: true,
  namaKepalaSekolah: '',
  nipKepalaSekolah: '',
  tanggalPengantar: SCHOOL_INFO.defaultTanggalPengantar,
};

function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function generateSafeDocId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}_${randomPart}`.slice(0, 64);
}

export async function submitSurveyResponse(
  input: SurveyResponseInput
): Promise<{ id: string; totalSkor: number; indeksResponden: number }> {
  const responseId = generateSafeDocId('resp');
  const path = `survey_responses/${responseId}`;

  const cleanScores = {} as ScoreMap;
  let totalSkor = 0;
  for (const q of ALL_QUESTIONS) {
    const raw = Number(input.scores[q.key]);
    const clamped = Math.min(5, Math.max(1, Math.round(raw))) as LikertScore;
    cleanScores[q.key] = clamped;
    totalSkor += clamped;
  }

  const indeksResponden = Number(((totalSkor / 125) * 100).toFixed(2));

  const payload = {
    namaOrangTua: sanitizeText(input.namaOrangTua, FIELD_LIMITS.namaOrangTuaMax),
    kelasAnak: input.kelasAnak,
    hubungan: input.hubungan,
    scores: cleanScores,
    totalSkor,
    indeksResponden,
    kelebihan: sanitizeText(input.kelebihan, FIELD_LIMITS.openAnswerMax),
    perluDiperbaiki: sanitizeText(input.perluDiperbaiki, FIELD_LIMITS.openAnswerMax),
    harapan: sanitizeText(input.harapan, FIELD_LIMITS.openAnswerMax),
    saranLainnya: sanitizeText(input.saranLainnya, FIELD_LIMITS.openAnswerMax),
    kepuasanKeseluruhan: input.kepuasanKeseluruhan,
    rekomendasi: input.rekomendasi,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'survey_responses', responseId), payload);
    return { id: responseId, totalSkor, indeksResponden };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSurveySettings(): Promise<SurveySettingsData> {
  const path = 'survey_settings/default';
  try {
    const snap = await getDoc(doc(db, 'survey_settings', 'default'));
    if (!snap.exists()) {
      return DEFAULT_SURVEY_SETTINGS;
    }
    const data = snap.data();
    return {
      isOpen: typeof data.isOpen === 'boolean' ? data.isOpen : true,
      namaKepalaSekolah:
        typeof data.namaKepalaSekolah === 'string' ? data.namaKepalaSekolah : '',
      nipKepalaSekolah:
        typeof data.nipKepalaSekolah === 'string' ? data.nipKepalaSekolah : '',
      tanggalPengantar:
        typeof data.tanggalPengantar === 'string' && data.tanggalPengantar.trim().length > 0
          ? data.tanggalPengantar
          : DEFAULT_SURVEY_SETTINGS.tanggalPengantar,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSurveySettings(settings: SurveySettingsData): Promise<void> {
  const path = 'survey_settings/default';
  const payload = {
    isOpen: Boolean(settings.isOpen),
    namaKepalaSekolah: sanitizeText(
      settings.namaKepalaSekolah,
      FIELD_LIMITS.namaKepalaSekolahMax
    ),
    nipKepalaSekolah: sanitizeText(
      settings.nipKepalaSekolah,
      FIELD_LIMITS.nipKepalaSekolahMax
    ),
    tanggalPengantar:
      sanitizeText(settings.tanggalPengantar, FIELD_LIMITS.tanggalPengantarMax) ||
      DEFAULT_SURVEY_SETTINGS.tanggalPengantar,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'survey_settings', 'default'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkIsAdmin(uid: string, email: string | null | undefined): Promise<boolean> {
  if (email && email.toLowerCase() === SCHOOL_INFO.bootstrappedAdminEmail) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchSurveyResponses(): Promise<SurveyResponseRecord[]> {
  const path = 'survey_responses';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(500)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const createdAtTs = data.createdAt as Timestamp | undefined;
      return {
        id: docSnap.id,
        namaOrangTua: typeof data.namaOrangTua === 'string' ? data.namaOrangTua : '',
        kelasAnak: data.kelasAnak as KelasOption,
        hubungan: data.hubungan as HubunganOption,
        scores: data.scores as ScoreMap,
        totalSkor: Number(data.totalSkor || 0),
        indeksResponden: Number(data.indeksResponden || 0),
        kelebihan: typeof data.kelebihan === 'string' ? data.kelebihan : '',
        perluDiperbaiki: typeof data.perluDiperbaiki === 'string' ? data.perluDiperbaiki : '',
        harapan: typeof data.harapan === 'string' ? data.harapan : '',
        saranLainnya: typeof data.saranLainnya === 'string' ? data.saranLainnya : '',
        kepuasanKeseluruhan: data.kepuasanKeseluruhan as KepuasanUmumOption,
        rekomendasi: data.rekomendasi as RekomendasiOption,
        createdAt: createdAtTs ? createdAtTs.toDate() : new Date(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteSurveyResponse(responseId: string): Promise<void> {
  const path = `survey_responses/${responseId}`;
  try {
    await deleteDoc(doc(db, 'survey_responses', responseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchFollowUpPlans(): Promise<FollowUpPlanRecord[]> {
  const path = 'follow_up_plans';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const createdAtTs = data.createdAt as Timestamp | undefined;
      const updatedAtTs = data.updatedAt as Timestamp | undefined;
      return {
        id: docSnap.id,
        aspek: String(data.aspek || ''),
        rencana: String(data.rencana || ''),
        penanggungJawab: String(data.penanggungJawab || ''),
        waktu: String(data.waktu || ''),
        status: (data.status || 'Direncanakan') as FollowUpStatus,
        createdBy: String(data.createdBy || ''),
        createdAt: createdAtTs ? createdAtTs.toDate() : new Date(),
        updatedAt: updatedAtTs ? updatedAtTs.toDate() : new Date(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFollowUpPlan(input: FollowUpPlanInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Autentikasi admin diperlukan untuk menambah rencana tindak lanjut.');
  }
  const planId = generateSafeDocId('rtl');
  const path = `follow_up_plans/${planId}`;
  const payload = {
    aspek: sanitizeText(input.aspek, FIELD_LIMITS.aspekMax),
    rencana: sanitizeText(input.rencana, FIELD_LIMITS.rencanaMax),
    penanggungJawab: sanitizeText(input.penanggungJawab, FIELD_LIMITS.penanggungJawabMax),
    waktu: sanitizeText(input.waktu, FIELD_LIMITS.waktuMax),
    status: input.status,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'follow_up_plans', planId), payload);
    return planId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFollowUpPlan(
  planId: string,
  input: FollowUpPlanInput
): Promise<void> {
  const path = `follow_up_plans/${planId}`;
  const payload = {
    aspek: sanitizeText(input.aspek, FIELD_LIMITS.aspekMax),
    rencana: sanitizeText(input.rencana, FIELD_LIMITS.rencanaMax),
    penanggungJawab: sanitizeText(input.penanggungJawab, FIELD_LIMITS.penanggungJawabMax),
    waktu: sanitizeText(input.waktu, FIELD_LIMITS.waktuMax),
    status: input.status,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'follow_up_plans', planId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFollowUpPlan(planId: string): Promise<void> {
  const path = `follow_up_plans/${planId}`;
  try {
    await deleteDoc(doc(db, 'follow_up_plans', planId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Analytics Computation matching Section G (Pedoman Pengolahan Hasil Survei) ---

export interface DimensionMetric {
  id: number;
  title: string;
  shortTitle: string;
  totalScore: number;
  maxScore: number;
  indeks: number;
  avgScore: number;
  category: IndexCategory;
}

export interface QuestionMetric {
  no: number;
  key: ScoreKey;
  dimensionId: number;
  dimensionShortTitle: string;
  text: string;
  totalScore: number;
  maxScore: number;
  indeks: number;
  avgScore: number;
  category: IndexCategory;
  distribution: Record<LikertScore, number>;
}

export interface SurveyAnalytics {
  totalResponden: number;
  totalSkorDiperoleh: number;
  totalSkorMaksimal: number;
  indeksKeseluruhan: number;
  kategoriKeseluruhan: IndexCategory;
  dimensionMetrics: DimensionMetric[];
  questionMetrics: QuestionMetric[];
  lowestQuestions: QuestionMetric[];
  highestQuestions: QuestionMetric[];
  byKelas: { kelas: KelasOption; count: number; indeks: number }[];
  byHubungan: { hubungan: HubunganOption; count: number; pct: number }[];
  byRekomendasi: { label: RekomendasiOption; count: number; pct: number }[];
  byKepuasanUmum: { label: KepuasanUmumOption; count: number; pct: number }[];
  rekomendasiYaPct: number;
}

export function computeSurveyAnalytics(responses: SurveyResponseRecord[]): SurveyAnalytics {
  const totalResponden = responses.length;
  const totalSkorDiperoleh = responses.reduce((sum, r) => sum + r.totalSkor, 0);
  const totalSkorMaksimal = totalResponden * ALL_QUESTIONS.length * 5;
  const indeksKeseluruhan =
    totalSkorMaksimal > 0 ? (totalSkorDiperoleh / totalSkorMaksimal) * 100 : 0;

  const dimensionMetrics: DimensionMetric[] = SURVEY_DIMENSIONS.map((dim) => {
    const dimKeys = dim.questions.map((q) => q.key);
    let dimTotal = 0;
    for (const r of responses) {
      for (const k of dimKeys) {
        dimTotal += r.scores[k] || 0;
      }
    }
    const dimMax = totalResponden * dimKeys.length * 5;
    const indeks = dimMax > 0 ? (dimTotal / dimMax) * 100 : 0;
    const avgScore =
      totalResponden > 0 ? dimTotal / (totalResponden * dimKeys.length) : 0;
    return {
      id: dim.id,
      title: dim.title,
      shortTitle: dim.shortTitle,
      totalScore: dimTotal,
      maxScore: dimMax,
      indeks,
      avgScore,
      category: getIndexCategory(indeks),
    };
  });

  const questionMetrics: QuestionMetric[] = ALL_QUESTIONS.map((q) => {
    const dim = SURVEY_DIMENSIONS.find((d) => d.id === q.dimensionId)!;
    const distribution: Record<LikertScore, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let qTotal = 0;
    for (const r of responses) {
      const score = r.scores[q.key];
      if (score >= 1 && score <= 5) {
        qTotal += score;
        distribution[score] += 1;
      }
    }
    const qMax = totalResponden * 5;
    const indeks = qMax > 0 ? (qTotal / qMax) * 100 : 0;
    const avgScore = totalResponden > 0 ? qTotal / totalResponden : 0;
    return {
      no: q.no,
      key: q.key,
      dimensionId: q.dimensionId,
      dimensionShortTitle: dim.shortTitle,
      text: q.text,
      totalScore: qTotal,
      maxScore: qMax,
      indeks,
      avgScore,
      category: getIndexCategory(indeks),
      distribution,
    };
  });

  const sortedByIndex = [...questionMetrics].sort((a, b) => a.indeks - b.indeks);
  const lowestQuestions = sortedByIndex.slice(0, 3);
  const highestQuestions = [...sortedByIndex].reverse().slice(0, 3);

  const kelasList: KelasOption[] = [
    'Kelas 1',
    'Kelas 2',
    'Kelas 3',
    'Kelas 4',
    'Kelas 5',
    'Kelas 6',
  ];
  const byKelas = kelasList.map((kelas) => {
    const group = responses.filter((r) => r.kelasAnak === kelas);
    const groupScore = group.reduce((s, r) => s + r.totalSkor, 0);
    const groupMax = group.length * 125;
    return {
      kelas,
      count: group.length,
      indeks: groupMax > 0 ? (groupScore / groupMax) * 100 : 0,
    };
  });

  const hubunganList: HubunganOption[] = ['Ayah', 'Ibu', 'Wali murid'];
  const byHubungan = hubunganList.map((hubungan) => {
    const count = responses.filter((r) => r.hubungan === hubungan).length;
    return {
      hubungan,
      count,
      pct: totalResponden > 0 ? (count / totalResponden) * 100 : 0,
    };
  });

  const rekList: RekomendasiOption[] = ['Ya', 'Ragu-ragu', 'Tidak'];
  const byRekomendasi = rekList.map((label) => {
    const count = responses.filter((r) => r.rekomendasi === label).length;
    return {
      label,
      count,
      pct: totalResponden > 0 ? (count / totalResponden) * 100 : 0,
    };
  });

  const kepList: KepuasanUmumOption[] = [
    'Sangat Puas',
    'Puas',
    'Cukup Puas',
    'Kurang Puas',
    'Tidak Puas',
  ];
  const byKepuasanUmum = kepList.map((label) => {
    const count = responses.filter((r) => r.kepuasanKeseluruhan === label).length;
    return {
      label,
      count,
      pct: totalResponden > 0 ? (count / totalResponden) * 100 : 0,
    };
  });

  const rekomendasiYaPct = byRekomendasi[0]?.pct ?? 0;

  return {
    totalResponden,
    totalSkorDiperoleh,
    totalSkorMaksimal,
    indeksKeseluruhan,
    kategoriKeseluruhan: getIndexCategory(indeksKeseluruhan),
    dimensionMetrics,
    questionMetrics,
    lowestQuestions,
    highestQuestions,
    byKelas,
    byHubungan,
    byRekomendasi,
    byKepuasanUmum,
    rekomendasiYaPct,
  };
}

export function buildResponsesCsv(responses: SurveyResponseRecord[]): string {
  const headers = [
    'Tanggal',
    'Nama Orang Tua/Wali',
    'Kelas Anak',
    'Hubungan',
    ...ALL_QUESTIONS.map((q) => `P${q.no}`),
    'Total Skor',
    'Indeks Kepuasan',
    'Kepuasan Keseluruhan',
    'Rekomendasi',
    'Kelebihan (E.1)',
    'Perlu Diperbaiki (E.2)',
    'Harapan (E.3)',
    'Saran Lainnya (E.4)',
  ];

  const escapeCsv = (val: string | number): string => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = responses.map((r) => [
    r.createdAt.toLocaleString('id-ID'),
    r.namaOrangTua || 'Anonim',
    r.kelasAnak,
    r.hubungan,
    ...ALL_QUESTIONS.map((q) => r.scores[q.key] ?? ''),
    r.totalSkor,
    r.indeksResponden.toFixed(2),
    r.kepuasanKeseluruhan,
    r.rekomendasi,
    r.kelebihan,
    r.perluDiperbaiki,
    r.harapan,
    r.saranLainnya,
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
}
