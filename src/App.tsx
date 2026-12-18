import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Check, Copy } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SurveyFormView } from './components/SurveyFormView';
import { ShareLinkView } from './components/ShareLinkView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { SCHOOL_INFO } from './data/surveyInstrument';
import { auth } from './lib/firebase';
import {
  DEFAULT_SURVEY_SETTINGS,
  fetchSurveySettings,
  SurveySettingsData,
} from './lib/surveyService';

type AppView = 'survei' | 'bagikan' | 'dasbor';

function getInitialViewFromUrl(): AppView {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('halaman');
  if (view === 'bagikan' || view === 'dasbor') {
    return view;
  }
  return 'survei';
}

function AppShell() {
  const [view, setView] = useState<AppView>(getInitialViewFromUrl);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [settings, setSettings] = useState<SurveySettingsData>(DEFAULT_SURVEY_SETTINGS);
  const [copiedTopLink, setCopiedTopLink] = useState(false);

  const surveyUrl = useMemo(() => {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    return url.toString();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    fetchSurveySettings()
      .then((loaded) => {
        if (active) setSettings(loaded);
      })
      .catch(() => {
        // Fallback to default settings if unreadable or not yet initialized
      });
    return () => {
      active = false;
    };
  }, []);

  const navigateTo = (nextView: AppView) => {
    setView(nextView);
    const url = new URL(window.location.href);
    if (nextView === 'survei') {
      url.searchParams.delete('halaman');
    } else {
      url.searchParams.set('halaman', nextView);
    }
    window.history.replaceState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopySurveyLink = async () => {
    try {
      await navigator.clipboard.writeText(surveyUrl);
      setCopiedTopLink(true);
      setTimeout(() => setCopiedTopLink(false), 2000);
    } catch {
      navigateTo('bagikan');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF9] text-slate-900">
      {/* Top Bar: Strict 3-zone single-line contract */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#E2E8E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('survei')}
            className="text-base sm:text-lg font-bold tracking-tight text-[#14532D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            UPT SD Negeri 029 Bentenna
          </button>

          {/* Zone 2: Clean Typography Navigation Links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => navigateTo('survei')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'survei'
                  ? 'border-[#14532D] text-[#14532D] font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Isi Survei
            </button>
            <button
              type="button"
              onClick={() => navigateTo('bagikan')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'bagikan'
                  ? 'border-[#14532D] text-[#14532D] font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Bagikan Link
            </button>
            <button
              type="button"
              onClick={() => navigateTo('dasbor')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'dasbor'
                  ? 'border-[#14532D] text-[#14532D] font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Dasbor Sekolah
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleCopySurveyLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedTopLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedTopLink ? 'Link Disalin' : 'Salin Link Survei'}
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row (only below md, total sticky height stays under 15% mobile viewport) */}
        <nav
          aria-label="Navigasi seluler"
          className="md:hidden border-t border-slate-100 px-4 py-1.5 flex items-center justify-around text-xs font-medium text-slate-600 bg-white"
        >
          <button
            type="button"
            onClick={() => navigateTo('survei')}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap cursor-pointer ${
              view === 'survei' ? 'text-[#14532D] font-semibold bg-emerald-50' : ''
            }`}
          >
            Isi Survei
          </button>
          <button
            type="button"
            onClick={() => navigateTo('bagikan')}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap cursor-pointer ${
              view === 'bagikan' ? 'text-[#14532D] font-semibold bg-emerald-50' : ''
            }`}
          >
            Bagikan Link
          </button>
          <button
            type="button"
            onClick={() => navigateTo('dasbor')}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap cursor-pointer ${
              view === 'dasbor' ? 'text-[#14532D] font-semibold bg-emerald-50' : ''
            }`}
          >
            Dasbor Sekolah
          </button>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'survei' && (
          <SurveyFormView
            settings={settings}
            surveyUrl={surveyUrl}
            onNavigateShare={() => navigateTo('bagikan')}
          />
        )}
        {view === 'bagikan' && <ShareLinkView surveyUrl={surveyUrl} />}
        {view === 'dasbor' && (
          <AdminDashboardView
            user={user}
            authReady={authReady}
            settings={settings}
            onSettingsUpdated={setSettings}
          />
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="no-print border-t border-[#E2E8E5] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            {SCHOOL_INFO.namaSingkat} · {SCHOOL_INFO.alamat}
          </p>
          <p>Survei Kepuasan Orang Tua/Wali Murid Tahun {SCHOOL_INFO.tahun}</p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
