import { useState } from 'react';
import { Calendar, Check, Pencil, Trash2, Utensils, X } from 'lucide-react';
import { ApiError, diaryApi } from '../api/client';
import type { FoodEntry, NutritionNorm } from '../types/api';

interface DiaryPanelProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  entries: FoodEntry[];
  loading: boolean;
  norm: NutritionNorm | null;
  onGoToProfile: () => void;
  onEntriesChanged: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

interface ProgressRowProps {
  label: string;
  current: number;
  target: number | null;
  unit: string;
  barColor: string;
}

function ProgressRow({ label, current, target, unit, barColor }: ProgressRowProps) {
  const percent = target && target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const isOver = target !== null && current > target;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className={isOver ? 'font-semibold text-red-600' : 'text-slate-600'}>
          {current.toFixed(label === 'Калории' ? 0 : 1)}
          {target !== null ? ` / ${target} ${unit}` : ` ${unit}`}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all ${isOver ? 'bg-red-500' : barColor}`}
          style={{ width: `${target !== null ? percent : 0}%` }}
        />
      </div>
    </div>
  );
}

export function DiaryPanel({
  selectedDate,
  onDateChange,
  entries,
  loading,
  norm,
  onGoToProfile,
  onEntriesChanged,
  onNotify,
}: DiaryPanelProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editWeight, setEditWeight] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const totals = entries.reduce(
    (acc, item) => ({
      kcal: acc.kcal + item.totalKcal,
      protein: acc.protein + item.totalProtein,
      fat: acc.fat + item.totalFat,
      carbs: acc.carbs + item.totalCarbs,
    }),
    { kcal: 0, protein: 0, fat: 0, carbs: 0 },
  );

  function startEdit(entry: FoodEntry) {
    setEditingId(entry.id);
    setEditWeight(String(entry.weight));
  }

  async function saveEdit(entry: FoodEntry) {
    const numericWeight = Number(editWeight);
    if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
      onNotify('error', 'Вес должен быть больше 0 г.');
      return;
    }

    setBusyId(entry.id);
    try {
      await diaryApi.update(entry.id, {
        productId: entry.productId,
        weight: numericWeight,
        date: entry.date,
      });
      setEditingId(null);
      onNotify('success', 'Вес порции обновлён.');
      await onEntriesChanged();
    } catch (err) {
      if (err instanceof ApiError) {
        onNotify('error', err.message);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: number) {
    setBusyId(id);
    try {
      await diaryApi.remove(id);
      onNotify('success', 'Запись удалена из дневника.');
      await onEntriesChanged();
    } catch (err) {
      if (err instanceof ApiError) {
        onNotify('error', err.message);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Сводка КБЖУ за выбранный день */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-slate-900">Итоги за день</h2>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:border-emerald-500"
          />
        </div>

        <div className="space-y-3">
          <ProgressRow
            label="Калории"
            current={totals.kcal}
            target={norm?.kcal ?? null}
            unit="ккал"
            barColor="bg-emerald-500"
          />
          <ProgressRow
            label="Белки"
            current={totals.protein}
            target={norm?.protein ?? null}
            unit="г"
            barColor="bg-blue-500"
          />
          <ProgressRow
            label="Жиры"
            current={totals.fat}
            target={norm?.fat ?? null}
            unit="г"
            barColor="bg-amber-500"
          />
          <ProgressRow
            label="Углеводы"
            current={totals.carbs}
            target={norm?.carbs ?? null}
            unit="г"
            barColor="bg-teal-500"
          />
        </div>

        {!norm && (
          <div className="mt-4 flex items-center justify-between rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <span>Профиль не заполнен — дневная норма не рассчитана.</span>
            <button
              type="button"
              onClick={onGoToProfile}
              className="font-semibold text-amber-800 underline hover:text-amber-950"
            >
              Заполнить профиль
            </button>
          </div>
        )}
      </div>

      {/* Список приемов пищи */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Utensils className="h-5 w-5 text-emerald-600" />
            <h3 className="text-base font-semibold text-slate-900">
              Записи за {selectedDate}
            </h3>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {entries.length} шт.
          </span>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-slate-500">Загрузка дневника...</div>
        ) : entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
            За {selectedDate} записей пока нет. Найдите продукт слева и добавьте порцию.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {entries.map((entry) => {
              const isEditing = editingId === entry.id;
              const isBusy = busyId === entry.id;

              return (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-slate-900">
                      {entry.productName || `Продукт #${entry.productId}`}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {entry.weight} г · {Math.round(entry.totalKcal)} ккал · Б:{' '}
                      {entry.totalProtein.toFixed(1)} · Ж: {entry.totalFat.toFixed(1)} · У:{' '}
                      {entry.totalCarbs.toFixed(1)}
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0.1}
                        max={10000}
                        step="1"
                        value={editWeight}
                        onChange={(e) => setEditWeight(e.target.value)}
                        className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs outline-none focus:border-emerald-500"
                      />
                      <span className="text-xs text-slate-500">г</span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void saveEdit(entry)}
                        className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700 disabled:opacity-50"
                        title="Сохранить"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                        title="Отмена"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => startEdit(entry)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                        title="Изменить вес"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(entry.id)}
                        className="rounded-lg border border-red-100 p-1.5 text-red-600 transition hover:bg-red-50"
                        title="Удалить запись"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
