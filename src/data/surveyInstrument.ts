export const SCHOOL_INFO = {
  pemerintah: 'PEMERINTAH KABUPATEN LUWU UTARA',
  namaSekolah: 'UPT SD NEGERI 029 BENTENNA',
  namaSingkat: 'UPT SD Negeri 029 Bentenna',
  alamat: 'Desa Baebunta, Kecamatan Baebunta, Kabupaten Luwu Utara',
  judulSurvei: 'Survei Kepuasan Orang Tua/Wali Murid terhadap Layanan Sekolah',
  tahun: '2026',
  defaultTanggalPengantar: 'Bentenna, Desember 2026',
  pdfAssetPath:
    '/assets/aistudio/Survei_Kepuasan_Orang_Tua_UPT_SD_Negeri_029_Bentenna_2026__1__2492575e.pdf',
  bootstrappedAdminEmail: 'uptsdnegeribentennalutra@gmail.com',
} as const;

export const FIELD_LIMITS = {
  namaOrangTuaMax: 120,
  openAnswerMax: 1000,
  aspekMax: 200,
  rencanaMax: 600,
  penanggungJawabMax: 150,
  waktuMax: 100,
  namaKepalaSekolahMax: 120,
  nipKepalaSekolahMax: 50,
  tanggalPengantarMax: 80,
} as const;

export const KELAS_OPTIONS = [
  'Kelas 1',
  'Kelas 2',
  'Kelas 3',
  'Kelas 4',
  'Kelas 5',
  'Kelas 6',
] as const;

export type KelasOption = (typeof KELAS_OPTIONS)[number];

export const HUBUNGAN_OPTIONS = ['Ayah', 'Ibu', 'Wali murid'] as const;

export type HubunganOption = (typeof HUBUNGAN_OPTIONS)[number];

export const LIKERT_OPTIONS = [
  { skor: 5, label: 'Sangat Puas', shortLabel: 'Sangat Puas' },
  { skor: 4, label: 'Puas', shortLabel: 'Puas' },
  { skor: 3, label: 'Cukup Puas', shortLabel: 'Cukup Puas' },
  { skor: 2, label: 'Kurang Puas', shortLabel: 'Kurang Puas' },
  { skor: 1, label: 'Tidak Puas', shortLabel: 'Tidak Puas' },
] as const;

export type LikertScore = 1 | 2 | 3 | 4 | 5;

export const KEPUASAN_UMUM_OPTIONS = [
  'Sangat Puas',
  'Puas',
  'Cukup Puas',
  'Kurang Puas',
  'Tidak Puas',
] as const;

export type KepuasanUmumOption = (typeof KEPUASAN_UMUM_OPTIONS)[number];

export const REKOMENDASI_OPTIONS = ['Ya', 'Ragu-ragu', 'Tidak'] as const;

export type RekomendasiOption = (typeof REKOMENDASI_OPTIONS)[number];

export const FOLLOW_UP_STATUS_OPTIONS = [
  'Direncanakan',
  'Berjalan',
  'Selesai',
] as const;

export type FollowUpStatus = (typeof FOLLOW_UP_STATUS_OPTIONS)[number];

export type ScoreKey =
  | 'q1' | 'q2' | 'q3' | 'q4' | 'q5'
  | 'q6' | 'q7' | 'q8' | 'q9' | 'q10' | 'q11'
  | 'q12' | 'q13' | 'q14' | 'q15'
  | 'q16' | 'q17' | 'q18' | 'q19' | 'q20'
  | 'q21' | 'q22' | 'q23' | 'q24' | 'q25';

export interface SurveyQuestion {
  no: number;
  key: ScoreKey;
  dimensionId: number;
  text: string;
}

export interface SurveyDimension {
  id: number;
  title: string;
  shortTitle: string;
  description: string;
  questions: SurveyQuestion[];
}

export const SURVEY_DIMENSIONS: SurveyDimension[] = [
  {
    id: 1,
    title: 'Pelayanan dan Manajemen Sekolah',
    shortTitle: 'Pelayanan & Manajemen',
    description:
      'Penilaian terhadap pelayanan administrasi, perhatian kepala sekolah, keterbukaan informasi, dan keadilan layanan.',
    questions: [
      {
        no: 1,
        key: 'q1',
        dimensionId: 1,
        text: 'Sekolah memberikan pelayanan administrasi dengan baik dan ramah.',
      },
      {
        no: 2,
        key: 'q2',
        dimensionId: 1,
        text: 'Kepala sekolah memberikan pelayanan dan perhatian terhadap kebutuhan orang tua/wali murid.',
      },
      {
        no: 3,
        key: 'q3',
        dimensionId: 1,
        text: 'Informasi mengenai kegiatan dan kebijakan sekolah disampaikan dengan jelas.',
      },
      {
        no: 4,
        key: 'q4',
        dimensionId: 1,
        text: 'Sekolah memberikan pelayanan secara adil tanpa membeda-bedakan peserta didik.',
      },
      {
        no: 5,
        key: 'q5',
        dimensionId: 1,
        text: 'Sekolah terbuka terhadap kritik, saran, dan masukan dari orang tua.',
      },
    ],
  },
  {
    id: 2,
    title: 'Pelayanan Pembelajaran dan Guru',
    shortTitle: 'Pembelajaran & Guru',
    description:
      'Penilaian terhadap keteraturan pembelajaran, sikap guru, ruang bertanya anak, serta pendampingan belajar.',
    questions: [
      {
        no: 6,
        key: 'q6',
        dimensionId: 2,
        text: 'Guru melaksanakan pembelajaran dengan baik dan teratur.',
      },
      {
        no: 7,
        key: 'q7',
        dimensionId: 2,
        text: 'Guru menunjukkan sikap ramah, sabar, dan perhatian kepada peserta didik.',
      },
      {
        no: 8,
        key: 'q8',
        dimensionId: 2,
        text: 'Guru memberikan kesempatan kepada peserta didik untuk aktif bertanya dan berpendapat.',
      },
      {
        no: 9,
        key: 'q9',
        dimensionId: 2,
        text: 'Guru memberikan informasi mengenai perkembangan belajar anak.',
      },
      {
        no: 10,
        key: 'q10',
        dimensionId: 2,
        text: 'Guru memberikan perhatian terhadap kesulitan belajar yang dialami anak.',
      },
      {
        no: 11,
        key: 'q11',
        dimensionId: 2,
        text: 'Guru menanamkan nilai kedisiplinan, tanggung jawab, dan karakter positif kepada peserta didik.',
      },
    ],
  },
  {
    id: 3,
    title: 'Komunikasi dan Kerja Sama dengan Orang Tua',
    shortTitle: 'Komunikasi Orang Tua',
    description:
      'Penilaian terhadap kemudahan menghubungi guru, keterlibatan orang tua, dan penyampaian informasi terkait anak.',
    questions: [
      {
        no: 12,
        key: 'q12',
        dimensionId: 3,
        text: 'Sekolah menjalin komunikasi yang baik dengan orang tua/wali murid.',
      },
      {
        no: 13,
        key: 'q13',
        dimensionId: 3,
        text: 'Guru mudah dihubungi ketika orang tua membutuhkan informasi terkait anak.',
      },
      {
        no: 14,
        key: 'q14',
        dimensionId: 3,
        text: 'Sekolah melibatkan orang tua dalam kegiatan atau program sekolah.',
      },
      {
        no: 15,
        key: 'q15',
        dimensionId: 3,
        text: 'Sekolah memberikan informasi apabila terdapat permasalahan yang berkaitan dengan peserta didik.',
      },
    ],
  },
  {
    id: 4,
    title: 'Sarana, Prasarana, dan Lingkungan Sekolah',
    shortTitle: 'Sarana & Lingkungan',
    description:
      'Penilaian terhadap kelayakan ruang kelas, kebersihan lingkungan dan sanitasi toilet, serta keamanan sekolah.',
    questions: [
      {
        no: 16,
        key: 'q16',
        dimensionId: 4,
        text: 'Ruang kelas dan fasilitas pembelajaran cukup memadai.',
      },
      {
        no: 17,
        key: 'q17',
        dimensionId: 4,
        text: 'Lingkungan sekolah bersih, sehat, dan nyaman.',
      },
      {
        no: 18,
        key: 'q18',
        dimensionId: 4,
        text: 'Fasilitas sanitasi dan toilet sekolah terjaga kebersihannya.',
      },
      {
        no: 19,
        key: 'q19',
        dimensionId: 4,
        text: 'Sekolah memiliki lingkungan yang aman dan mendukung kegiatan belajar.',
      },
      {
        no: 20,
        key: 'q20',
        dimensionId: 4,
        text: 'Sarana dan prasarana sekolah dimanfaatkan dengan baik untuk mendukung pembelajaran.',
      },
    ],
  },
  {
    id: 5,
    title: 'Pembinaan Karakter dan Pelayanan Peserta Didik',
    shortTitle: 'Karakter & Peserta Didik',
    description:
      'Penilaian terhadap pembiasaan disiplin, sopan santun, keamanan peserta didik, pengembangan bakat, dan suasana belajar inklusif.',
    questions: [
      {
        no: 21,
        key: 'q21',
        dimensionId: 5,
        text: 'Sekolah membiasakan peserta didik untuk bersikap disiplin dan bertanggung jawab.',
      },
      {
        no: 22,
        key: 'q22',
        dimensionId: 5,
        text: 'Sekolah menanamkan nilai sopan santun dan saling menghargai.',
      },
      {
        no: 23,
        key: 'q23',
        dimensionId: 5,
        text: 'Sekolah memberikan perhatian terhadap keamanan dan kenyamanan peserta didik.',
      },
      {
        no: 24,
        key: 'q24',
        dimensionId: 5,
        text: 'Sekolah memberikan kesempatan kepada peserta didik untuk mengembangkan bakat dan minat.',
      },
      {
        no: 25,
        key: 'q25',
        dimensionId: 5,
        text: 'Sekolah berupaya menciptakan suasana belajar yang menyenangkan dan inklusif.',
      },
    ],
  },
];

export const ALL_QUESTIONS: SurveyQuestion[] = SURVEY_DIMENSIONS.flatMap(
  (dim) => dim.questions
);

export const OPEN_QUESTIONS = [
  {
    key: 'kelebihan' as const,
    no: 1,
    label:
      'Menurut Bapak/Ibu, apa kelebihan atau hal positif dari pelayanan UPT SD Negeri 029 Bentenna?',
    placeholder: 'Tuliskan hal positif yang Bapak/Ibu rasakan selama anak bersekolah di sini...',
  },
  {
    key: 'perluDiperbaiki' as const,
    no: 2,
    label:
      'Hal apa yang menurut Bapak/Ibu masih perlu diperbaiki atau ditingkatkan oleh sekolah?',
    placeholder: 'Tuliskan masukan perbaikan terkait pembelajaran, fasilitas, atau komunikasi...',
  },
  {
    key: 'harapan' as const,
    no: 3,
    label:
      'Apa harapan Bapak/Ibu terhadap pelayanan dan kualitas pendidikan di UPT SD Negeri 029 Bentenna pada tahun mendatang?',
    placeholder: 'Tuliskan harapan Bapak/Ibu untuk perkembangan sekolah ke depan...',
  },
  {
    key: 'saranLainnya' as const,
    no: 4,
    label: 'Apakah Bapak/Ibu memiliki saran atau masukan lainnya untuk kemajuan sekolah?',
    placeholder: 'Tuliskan saran atau masukan tambahan (opsional)...',
  },
];

export interface IndexCategory {
  label: KepuasanUmumOption;
  rangeText: string;
  min: number;
  max: number;
  tone: 'emerald' | 'green' | 'amber' | 'orange' | 'red';
}

export const INDEX_CATEGORIES: IndexCategory[] = [
  { label: 'Sangat Puas', rangeText: '88–100', min: 88, max: 100, tone: 'emerald' },
  { label: 'Puas', rangeText: '76–87,99', min: 76, max: 87.99, tone: 'green' },
  { label: 'Cukup Puas', rangeText: '64–75,99', min: 64, max: 75.99, tone: 'amber' },
  { label: 'Kurang Puas', rangeText: '52–63,99', min: 52, max: 63.99, tone: 'orange' },
  { label: 'Tidak Puas', rangeText: '20–51,99', min: 20, max: 51.99, tone: 'red' },
];

export function getIndexCategory(indeks: number): IndexCategory {
  if (indeks >= 88) return INDEX_CATEGORIES[0];
  if (indeks >= 76) return INDEX_CATEGORIES[1];
  if (indeks >= 64) return INDEX_CATEGORIES[2];
  if (indeks >= 52) return INDEX_CATEGORIES[3];
  return INDEX_CATEGORIES[4];
}

export function formatIndonesianNumber(value: number, decimals = 2): string {
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
