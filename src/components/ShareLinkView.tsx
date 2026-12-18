import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  FileText,
  Link2,
  MessageSquare,
  Printer,
} from 'lucide-react';
import { SCHOOL_INFO } from '../data/surveyInstrument';

interface ShareLinkViewProps {
  surveyUrl: string;
}

export const ShareLinkView: React.FC<ShareLinkViewProps> = ({ surveyUrl }) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [waMessage, setWaMessage] = useState(
    `Assalamu'alaikum warahmatullahi wabarakatuh / Salam sejahtera,\n\nYth. Bapak/Ibu Orang Tua/Wali Murid UPT SD Negeri 029 Bentenna,\n\nDalam rangka meningkatkan mutu pelayanan pendidikan tahun 2026, kami mohon kesediaan Bapak/Ibu untuk mengisi Survei Kepuasan Orang Tua/Wali Murid melalui tautan resmi berikut:\n\n${surveyUrl}\n\nPengisian hanya memerlukan waktu sekitar 3–5 menit dan identitas tidak wajib dicantumkan. Atas partisipasi dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.\n\nHormat kami,\nKepala UPT SD Negeri 029 Bentenna`
  );

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(surveyUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2200);
    } catch {
      // Fallback ignored
    }
  };

  const handlePrintPoster = () => {
    window.print();
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(waMessage)}`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Screen Header */}
      <div className="no-print mb-8">
        <p className="text-xs text-slate-500 mb-1">
          {SCHOOL_INFO.namaSingkat} · Distribusi Tautan Survei {SCHOOL_INFO.tahun}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Tautan & Kode QR Survei Orang Tua/Wali Murid
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
          Bagikan tautan resmi ini ke grup WhatsApp kelas atau cetak poster Kode QR untuk ditempel
          di papan pengumuman sekolah agar orang tua dapat mengisi survei langsung dari ponsel.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Direct Link + WhatsApp Broadcast Template */}
        <div className="lg:col-span-7 space-y-6 no-print">
          {/* Official Link Box */}
          <section className="bg-white border border-[#E2E8E5] rounded-xl p-6">
            <div className="flex items-center gap-2 text-[#14532D] mb-2">
              <Link2 className="w-4 h-4" />
              <h2 className="text-base font-bold text-slate-900">Tautan Resmi Formulir Survei</h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mb-4">
              Orang tua/wali murid dapat membuka tautan ini tanpa perlu masuk (login) akun Google.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                readOnly
                value={surveyUrl}
                aria-label="Tautan resmi survei"
                onFocus={(e) => e.target.select()}
                className="flex-1 px-3.5 py-2.5 font-mono text-xs sm:text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#14532D]"
              />
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#14532D] text-white text-sm font-medium rounded-lg hover:bg-[#166534] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedUrl ? 'Tautan Disalin' : 'Salin Tautan'}
              </button>
            </div>
          </section>

          {/* WhatsApp Message Template */}
          <section className="bg-white border border-[#E2E8E5] rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-2">
              <div className="flex items-center gap-2 text-[#14532D]">
                <MessageSquare className="w-4 h-4" />
                <h2 className="text-base font-bold text-slate-900">
                  Pesan Siap Kirim untuk Grup WhatsApp Kelas
                </h2>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mb-4">
              Anda dapat menyesuaikan teks pengantar di bawah sebelum disalin atau dikirim langsung
              melalui WhatsApp.
            </p>

            <textarea
              rows={9}
              value={waMessage}
              onChange={(e) => setWaMessage(e.target.value)}
              className="w-full px-4 py-3 text-sm text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] leading-relaxed"
            />

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#14532D] text-white text-sm font-medium rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4" />
                Kirim via WhatsApp
              </a>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-slate-700 border border-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedMessage ? <Check className="w-4 h-4 text-[#14532D]" /> : <Copy className="w-4 h-4" />}
                {copiedMessage ? 'Pesan Disalin' : 'Salin Teks Pesan'}
              </button>
              <a
                href={SCHOOL_INFO.pdfAssetPath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-[#14532D] transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4" />
                Versi Cetak PDF Asli
              </a>
            </div>
          </section>
        </div>

        {/* Right Column: Printable QR Poster */}
        <div className="lg:col-span-5">
          <section className="bg-white border border-[#E2E8E5] rounded-xl p-6 sm:p-8 text-center">
            <p className="text-[11px] font-semibold tracking-wider text-slate-500">
              {SCHOOL_INFO.pemerintah}
            </p>
            <h2 className="text-lg font-bold text-[#14532D] mt-1">{SCHOOL_INFO.namaSekolah}</h2>
            <p className="text-xs text-slate-500 mt-0.5 pb-5 border-b border-slate-200">
              {SCHOOL_INFO.alamat}
            </p>

            <div className="py-6">
              <p className="text-sm font-semibold text-slate-900 mb-1">
                Pindai Kode QR untuk Mengisi Survei
              </p>
              <p className="text-xs text-slate-500 mb-5">
                Survei Kepuasan Orang Tua/Wali Murid Tahun {SCHOOL_INFO.tahun}
              </p>

              <div className="inline-flex p-4 bg-white border border-slate-200 rounded-xl">
                <QRCodeSVG
                  value={surveyUrl}
                  size={200}
                  level="M"
                  fgColor="#14532D"
                  bgColor="#FFFFFF"
                />
              </div>

              <p className="mt-4 font-mono text-[11px] text-slate-500 break-all px-2">
                {surveyUrl}
              </p>
            </div>

            <div className="pt-5 border-t border-slate-100 no-print">
              <button
                type="button"
                onClick={handlePrintPoster}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-slate-800 border border-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                Cetak Poster Kode QR
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
