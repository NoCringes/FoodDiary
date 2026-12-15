import { useCallback, useEffect, useState } from 'react';
import { BarChart3, BookOpen, LogOut, Salad, User } from 'lucide-react';
import {
  ApiError,
  clearStoredAuth,
  diaryApi,
  getApiBaseUrl,
  getStoredAuth,
  profileApi,
  saveStoredAuth,
  setUnauthorizedHandler,
} from './api/client';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { AuthScreen } from './components/AuthScreen';
import { DiaryPanel } from './components/DiaryPanel';
import { ProductSearchPanel } from './components/ProductSearchPanel';
import { ProfilePanel } from './components/ProfilePanel';
import { Toast, type ToastMessage } from './components/Toast';
import type { FoodEntry, NutritionNorm } from './types/api';

type Tab = 'diary' | 'analytics' | 'profile';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function App() {
  const initialAuth = getStoredAuth();
  const [token, setToken] = useState<string | null>(initialAuth.token);
  const [email, setEmail] = useState<string | null>(initialAuth.email);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<Tab>('diary');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayIso());

  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [diaryLoading, setDiaryLoading] = useState(false);
  const [norm, setNorm] = useState<NutritionNorm | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleLogout = useCallback((notice?: string) => {
    clearStoredAuth();
    setToken(null);
    setEmail(null);
    setEntries([]);
    setNorm(null);
    setSessionNotice(notice ?? null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      handleLogout('Сессия истекла или токен недействителен. Войдите снова.');
    });
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  const loadDiary = useCallback(async () => {
    if (!token) return;
    setDiaryLoading(true);
    try {
      const data = await diaryApi.getByDate(selectedDate);
      setEntries(data);
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        notify('error', err.message);
      }
    } finally {
      setDiaryLoading(false);
    }
  }, [token, selectedDate, notify]);

  const loadNorm = useCallback(async () => {
    if (!token) return;
    try {
      const data = await profileApi.getNorm();
      setNorm(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNorm(null);
      } else if (err instanceof ApiError && err.status !== 401) {
        notify('error', err.message);
      }
    }
  }, [token, notify]);

  useEffect(() => {
    if (!token) return;
    void loadDiary();
  }, [token, loadDiary]);

  useEffect(() => {
    if (!token) return;
    void loadNorm();
  }, [token, loadNorm]);

  function handleAuthSuccess(newToken: string, userEmail: string) {
    saveStoredAuth(newToken, userEmail);
    setToken(newToken);
    setEmail(userEmail);
    setSessionNotice(null);
    setActiveTab('diary');
  }

  if (!token) {
    return <AuthScreen sessionNotice={sessionNotice} onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Salad className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold leading-tight text-slate-900">FoodDiary</div>
              <div className="text-[11px] text-slate-500">API: {getApiBaseUrl()}</div>
            </div>
          </div>

          <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('diary')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === 'diary'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Дневник
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === 'analytics'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Аналитика
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === 'profile'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="h-4 w-4" />
              Профиль
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-600 sm:inline">{email}</span>
            <button
              type="button"
              onClick={() => handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {activeTab === 'diary' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <ProductSearchPanel
                selectedDate={selectedDate}
                onEntryAdded={() => void loadDiary()}
                onNotify={notify}
              />
            </div>
            <div className="lg:col-span-6">
              <DiaryPanel
                selectedDate={selectedDate}
                onDateChange={setSelectedDate}
                entries={entries}
                loading={diaryLoading}
                norm={norm}
                onGoToProfile={() => setActiveTab('profile')}
                onEntriesChanged={loadDiary}
                onNotify={notify}
              />
            </div>
          </div>
        )}

        {activeTab === 'analytics' && <AnalyticsPanel norm={norm} onNotify={notify} />}

        {activeTab === 'profile' && (
          <ProfilePanel norm={norm} onProfileChanged={loadNorm} onNotify={notify} />
        )}
      </main>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default App;
