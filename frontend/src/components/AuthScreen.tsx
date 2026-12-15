import { useState, type FormEvent } from 'react';
import { Lock, Mail, Salad, Server, Settings2 } from 'lucide-react';
import { ApiError, authApi, getApiBaseUrl, setApiBaseUrl } from '../api/client';

interface AuthScreenProps {
  sessionNotice: string | null;
  onAuthSuccess: (token: string, email: string) => void;
}

export function AuthScreen({ sessionNotice, onAuthSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(sessionNotice);
  const [success, setSuccess] = useState<string | null>(null);
  const [showApiSettings, setShowApiSettings] = useState(false);
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Заполните email и пароль.');
      return;
    }

    if (mode === 'register' && password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await authApi.register(trimmedEmail, password);
        setSuccess(res.message || 'Регистрация успешна! Теперь выполните вход.');
        setMode('login');
      } else {
        const res = await authApi.login(trimmedEmail, password);
        onAuthSuccess(res.token, trimmedEmail);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Произошла непредвиденная ошибка.');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSaveApiUrl() {
    setApiBaseUrl(apiUrl);
    setApiUrl(getApiBaseUrl());
    setSuccess('Адрес API обновлён.');
    setError(null);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-slate-50 to-teal-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
            <Salad className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">FoodDiary</h1>
          <p className="mt-1 text-sm text-slate-600">
            Умный дневник питания с расчётом КБЖУ и интеграцией Open Food Facts
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Регистрация
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-sm font-medium text-slate-700">
                Пароль
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Минимум 6 символов' : 'Введите пароль'}
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? 'Выполняется запрос...'
                : mode === 'login'
                  ? 'Войти в дневник'
                  : 'Создать аккаунт'}
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowApiSettings((prev) => !prev)}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-700"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Настройки подключения к API
            </button>

            {showApiSettings && (
              <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <Server className="h-3.5 w-3.5" />
                  Base URL сервера
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleSaveApiUrl}
                    className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-900"
                  >
                    Применить
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setApiUrl('https://fooddiary-karasenko-daniil.msk1.amvera.tech/api')}
                    className="text-xs text-emerald-700 underline hover:text-emerald-800"
                  >
                    Amvera (Prod)
                  </button>
                  <button
                    type="button"
                    onClick={() => setApiUrl('http://localhost:5254/api')}
                    className="text-xs text-slate-600 underline hover:text-slate-800"
                  >
                    Localhost (5254)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
