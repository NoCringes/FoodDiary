import { useEffect, useState } from 'react';
import { BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError, analyticsApi } from '../api/client';
import type { DailyStats, MacroBalance, NutritionNorm } from '../types/api';

interface AnalyticsPanelProps {
  norm: NutritionNorm | null;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDaysAgoIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toIsoDate(date);
}

const MACRO_COLORS = ['#3b82f6', '#f59e0b', '#10b981'];

interface MacroPieDatum {
  name: string;
  value: number;
}

function buildMacroPieData(protein: number, fat: number, carbs: number): MacroPieDatum[] {
  return [
    { name: 'Белки', value: protein },
    { name: 'Жиры', value: fat },
    { name: 'Углеводы', value: carbs },
  ].filter((item) => item.value > 0);
}

interface MacroPieCardProps {
  title: string;
  subtitle: string;
  data: MacroPieDatum[];
  emptyText: string;
}

function MacroPieCard({ title, subtitle, data, emptyText }: MacroPieCardProps) {
  const totalGrams = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PieChartIcon className="h-5 w-5 text-emerald-600" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 text-center text-sm text-slate-500">
          {emptyText}
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={92}
                paddingAngle={3}
              >
                {data.map((entry, index) => (
                  <Cell key={entry.name} fill={MACRO_COLORS[index % MACRO_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number, name: string) => {
                  const pct = totalGrams > 0 ? Math.round((value / totalGrams) * 100) : 0;
                  return [`${value.toFixed(1)} г (${pct}%)`, name];
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function AnalyticsPanel({ norm, onNotify }: AnalyticsPanelProps) {
  const [fromDate, setFromDate] = useState(() => getDaysAgoIso(6));
  const [toDate, setToDate] = useState(() => toIsoDate(new Date()));
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([]);
  const [macros, setMacros] = useState<MacroBalance | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [caloriesRes, macrosRes] = await Promise.all([
          analyticsApi.getCalories(fromDate, toDate),
          analyticsApi.getMacros(fromDate, toDate),
        ]);
        if (!active) return;
        setDailyStats(caloriesRes);
        setMacros(macrosRes);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status !== 401) {
          onNotify('error', err.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [fromDate, toDate, onNotify]);

  function applyPreset(days: number) {
    setFromDate(getDaysAgoIso(days - 1));
    setToDate(toIsoDate(new Date()));
  }

  const chartDays = dailyStats.map((d) => ({
    date: d.date.slice(0, 10),
    kcal: Math.round(d.sumKcal),
    protein: d.sumProtein,
    fat: d.sumFat,
    carbs: d.sumCarbs,
  }));

  const actualMacroData = macros
    ? buildMacroPieData(macros.protein, macros.fat, macros.carbs)
    : [];

  const targetMacroData = norm
    ? buildMacroPieData(norm.protein, norm.fat, norm.carbs)
    : [];

  const avgKcal =
    dailyStats.length > 0
      ? Math.round(dailyStats.reduce((sum, d) => sum + d.sumKcal, 0) / dailyStats.length)
      : 0;

  return (
    <div className="space-y-6">
      {/* Фильтр периода */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-slate-700">Период:</span>
          {[7, 14, 30].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => applyPreset(days)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {days} дней
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
          />
          <span className="text-slate-400">—</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Сводные карточки */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500">Среднее в день</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{avgKcal} ккал</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500">Белки за период</div>
          <div className="mt-1 text-2xl font-bold text-blue-700">
            {macros ? macros.protein.toFixed(1) : 0} г
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500">Жиры за период</div>
          <div className="mt-1 text-2xl font-bold text-amber-600">
            {macros ? macros.fat.toFixed(1) : 0} г
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-slate-500">Углеводы за период</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">
            {macros ? macros.carbs.toFixed(1) : 0} г
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Построение графиков...
        </div>
      ) : (
        <div className="space-y-6">
          {/* График калорий по дням */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-emerald-600" />
              <h3 className="text-base font-semibold text-slate-900">Калории по дням</h3>
            </div>

            {chartDays.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
                Нет данных за выбранный период
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartDays} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      formatter={(value: number) => [`${value} ккал`, 'Калории']}
                    />
                    <Bar dataKey="kcal" fill="#10b981" radius={[6, 6, 0, 0]} name="Калории" />
                    {norm && (
                      <ReferenceLine
                        y={norm.kcal}
                        stroke="#ef4444"
                        strokeDasharray="4 4"
                        label={{
                          value: `Норма: ${norm.kcal}`,
                          position: 'insideTopRight',
                          fill: '#dc2626',
                          fontSize: 12,
                        }}
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Фактический и целевой баланс БЖУ */}
          <div className="grid gap-6 lg:grid-cols-2">
            <MacroPieCard
              title="Фактический баланс БЖУ"
              subtitle="Суммарно за выбранный период (г и %)"
              data={actualMacroData}
              emptyText="Нет данных о БЖУ за выбранный период"
            />
            <MacroPieCard
              title="Целевое распределение БЖУ"
              subtitle={
                norm
                  ? `По вашей суточной норме (${norm.kcal} ккал)`
                  : 'Рассчитывается по параметрам профиля'
              }
              data={targetMacroData}
              emptyText="Заполните профиль, чтобы увидеть целевое распределение БЖУ"
            />
          </div>
        </div>
      )}
    </div>
  );
}
