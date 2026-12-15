import { useEffect, useState, type FormEvent } from 'react';
import { Activity, Flame, Trash2, User } from 'lucide-react';
import { ApiError, profileApi } from '../api/client';
import type { Gender, Goal, NutritionNorm, ProfileInput } from '../types/api';

interface ProfilePanelProps {
  norm: NutritionNorm | null;
  onProfileChanged: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const ACTIVITY_OPTIONS = [
  { value: 1.2, label: '1.2 — Минимальная (сидячий образ жизни)' },
  { value: 1.375, label: '1.375 — Лёгкая (1–3 тренировки в неделю)' },
  { value: 1.55, label: '1.55 — Средняя (3–5 тренировок в неделю)' },
  { value: 1.725, label: '1.725 — Высокая (6–7 тренировок в неделю)' },
  { value: 1.9, label: '1.9 — Экстремальная (тяжёлый физический труд)' },
];

export function ProfilePanel({ norm, onProfileChanged, onNotify }: ProfilePanelProps) {
  const [hasProfile, setHasProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [weight, setWeight] = useState('70');
  const [height, setHeight] = useState('175');
  const [age, setAge] = useState('24');
  const [gender, setGender] = useState<Gender>('male');
  const [goal, setGoal] = useState<Goal>('maintain');
  const [activityLevel, setActivityLevel] = useState('1.375');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const profile = await profileApi.get();
        if (!active) return;
        setHasProfile(true);
        setWeight(String(profile.weight));
        setHeight(String(profile.height));
        setAge(String(profile.age));
        setGender(profile.gender);
        setGoal(profile.goal);
        setActivityLevel(String(profile.activityLevel));
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) {
          setHasProfile(false);
        } else if (err instanceof ApiError && err.status !== 401) {
          onNotify('error', err.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [onNotify]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: ProfileInput = {
      weight: Number(weight),
      height: Number(height),
      age: Number(age),
      gender,
      goal,
      activityLevel: Number(activityLevel),
    };

    if (
      !Number.isFinite(payload.weight) ||
      !Number.isFinite(payload.height) ||
      !Number.isFinite(payload.age) ||
      !Number.isFinite(payload.activityLevel)
    ) {
      onNotify('error', 'Проверьте числовые параметры профиля.');
      return;
    }

    setSaving(true);
    try {
      if (hasProfile) {
        await profileApi.update(payload);
        onNotify('success', 'Профиль обновлён, суточная норма пересчитана.');
      } else {
        await profileApi.create(payload);
        setHasProfile(true);
        onNotify('success', 'Профиль создан!');
      }
      await onProfileChanged();
    } catch (err) {
      if (err instanceof ApiError) {
        onNotify('error', err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    try {
      await profileApi.remove();
      setHasProfile(false);
      setConfirmDelete(false);
      onNotify('success', 'Профиль удалён.');
      await onProfileChanged();
    } catch (err) {
      if (err instanceof ApiError) {
        onNotify('error', err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Загрузка параметров профиля...
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {hasProfile ? 'Параметры профиля' : 'Заполните профиль'}
              </h2>
              <p className="text-xs text-slate-500">
                Используется формулой Миффлина-Сан Жеора для расчёта вашей суточной нормы
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Вес (кг)</label>
            <input
              type="number"
              step="0.1"
              min={20}
              max={400}
              required
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Рост (см)</label>
            <input
              type="number"
              min={80}
              max={260}
              required
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Возраст (лет)</label>
            <input
              type="number"
              min={10}
              max={120}
              required
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Пол</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="male">Мужской</option>
              <option value="female">Женский</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Цель</label>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as Goal)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="lose">Похудение (-20% ккал)</option>
              <option value="maintain">Поддержание веса</option>
              <option value="gain">Набор массы (+15% ккал)</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Уровень активности
            </label>
            <select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            >
              {ACTIVITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={String(opt.value)}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving
                ? 'Сохранение...'
                : hasProfile
                  ? 'Сохранить изменения'
                  : 'Создать профиль'}
            </button>

            {hasProfile && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                Удалить профиль
              </button>
            )}

            {hasProfile && confirmDelete && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-600">Точно удалить?</span>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={saving}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                >
                  Да, удалить
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Отмена
                </button>
              </div>
            )}
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">Суточная норма</h3>
            <p className="text-xs text-slate-500">Расчёт с сервера</p>
          </div>
        </div>

        {norm ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-emerald-50 p-4 text-center">
              <div className="text-xs font-medium uppercase tracking-wider text-emerald-700">
                Калории в день
              </div>
              <div className="mt-1 text-3xl font-bold text-emerald-900">{norm.kcal} ккал</div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Белки</div>
                <div className="mt-0.5 text-base font-semibold text-blue-700">{norm.protein} г</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Жиры</div>
                <div className="mt-0.5 text-base font-semibold text-amber-700">{norm.fat} г</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Углеводы</div>
                <div className="mt-0.5 text-base font-semibold text-emerald-700">
                  {norm.carbs} г
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            <Activity className="mx-auto mb-2 h-6 w-6 text-slate-400" />
            Заполните и сохраните профиль, чтобы сервер рассчитал вашу норму КБЖУ.
          </div>
        )}
      </div>
    </div>
  );
}
