import { useEffect, useState, type FormEvent } from 'react';
import { Calculator, Database, Globe, Plus, RefreshCw, Search } from 'lucide-react';
import { ApiError, calculatorApi, diaryApi, productsApi } from '../api/client';
import type {
  CachedProduct,
  CalculateResponse,
  FoodEntry,
  ProductSearchSource,
} from '../types/api';

interface ProductSearchPanelProps {
  selectedDate: string;
  onEntryAdded: (entry: FoodEntry) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function ProductSearchPanel({
  selectedDate,
  onEntryAdded,
  onNotify,
}: ProductSearchPanelProps) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [products, setProducts] = useState<CachedProduct[]>([]);
  const [source, setSource] = useState<ProductSearchSource | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<CachedProduct | null>(null);
  const [weight, setWeight] = useState('100');
  const [calculated, setCalculated] = useState<CalculateResponse | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [adding, setAdding] = useState(false);

  async function runSearch(forceRefresh = false) {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchError('Введите название продукта для поиска.');
      return;
    }

    setSearching(true);
    setSearchError(null);
    setSelectedProduct(null);
    setCalculated(null);

    try {
      const res = await productsApi.search(trimmed, forceRefresh);
      setProducts(res.products);
      setSource(res.source);
    } catch (err) {
      setProducts([]);
      setSource(null);
      if (err instanceof ApiError) {
        setSearchError(err.message);
      } else {
        setSearchError('Ошибка при поиске продуктов.');
      }
    } finally {
      setSearching(false);
    }
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    void runSearch(false);
  }

  // Пересчет порции через POST /api/calculator/portion при выборе продукта или изменении веса
  useEffect(() => {
    if (!selectedProduct) {
      setCalculated(null);
      return;
    }

    const numericWeight = Number(weight);
    if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
      setCalculated(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setCalculating(true);
      try {
        const res = await calculatorApi.calculatePortion({
          name: selectedProduct.name,
          weightG: numericWeight,
          kcal100g: selectedProduct.kcal100g,
          protein100g: selectedProduct.protein100g,
          fat100g: selectedProduct.fat100g,
          carbs100g: selectedProduct.carbs100g,
        });
        if (!cancelled) setCalculated(res);
      } catch {
        if (!cancelled) setCalculated(null);
      } finally {
        if (!cancelled) setCalculating(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedProduct, weight]);

  async function handleAddToDiary() {
    if (!selectedProduct) return;

    const numericWeight = Number(weight);
    if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
      onNotify('error', 'Укажите корректный вес порции больше 0 г.');
      return;
    }

    setAdding(true);
    try {
      const now = new Date();
      const timePart = now.toISOString().slice(10); // T...Z
      const entry = await diaryApi.add({
        productId: selectedProduct.id,
        weight: numericWeight,
        date: `${selectedDate}${timePart}`,
      });
      onEntryAdded(entry);
      onNotify('success', `Добавлено: ${selectedProduct.name} (${numericWeight} г)`);
      setSelectedProduct(null);
      setWeight('100');
      setCalculated(null);
    } catch (err) {
      if (err instanceof ApiError) {
        onNotify('error', err.message);
      }
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Поиск продуктов и калькулятор</h2>
        <p className="text-xs text-slate-500">
          Сначала проверяется кэш PostgreSQL, при отсутствии — запрос во внешний API Open Food Facts
        </p>
      </div>

      <form onSubmit={handleSearchSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Например: гречка, творог, банан..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {searching ? 'Поиск...' : 'Найти'}
        </button>
      </form>

      {source && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 font-medium">
            {source === 'cache' ? (
              <>
                <Database className="h-4 w-4 text-blue-600" />
                <span className="text-blue-800">
                  Источник: Локальный кэш PostgreSQL (быстрый ответ без внешнего запроса)
                </span>
              </>
            ) : (
              <>
                <Globe className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-800">
                  Источник: Open Food Facts API → сохранено в кэш PostgreSQL
                </span>
              </>
            )}
          </div>
          {source === 'cache' && (
            <button
              type="button"
              disabled={searching}
              onClick={() => void runSearch(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 transition hover:bg-slate-100"
            >
              <RefreshCw className="h-3 w-3" />
              Запросить в Open Food Facts
            </button>
          )}
        </div>
      )}

      {searchError && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {searchError}
        </div>
      )}

      {products.length > 0 && (
        <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
          {products.map((product) => {
            const isSelected = selectedProduct?.id === product.id;
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => {
                  setSelectedProduct(product);
                  setWeight('100');
                }}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-medium text-slate-900">{product.name}</div>
                  <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {Math.round(product.kcal100g)} ккал / 100г
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Б: {product.protein100g.toFixed(1)} г · Ж: {product.fat100g.toFixed(1)} г · У:{' '}
                  {product.carbs100g.toFixed(1)} г
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selectedProduct && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-950">
            <Calculator className="h-4 w-4 text-emerald-600" />
            Расчёт порции: {selectedProduct.name}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="w-36">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Вес порции (г)
              </label>
              <input
                type="number"
                min={0.1}
                max={10000}
                step="1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="button"
              disabled={adding || !calculated}
              onClick={handleAddToDiary}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {adding ? 'Добавление...' : `Добавить на ${selectedDate}`}
            </button>
          </div>

          <div className="mt-3 text-xs text-slate-700">
            {calculating ? (
              <span className="text-slate-500">Пересчёт КБЖУ...</span>
            ) : calculated ? (
              <div className="flex flex-wrap gap-3 font-medium">
                <span className="rounded-md bg-white px-2.5 py-1 shadow-sm">
                  🔥 {calculated.kcal} ккал
                </span>
                <span className="rounded-md bg-white px-2.5 py-1 text-blue-700 shadow-sm">
                  Б: {calculated.protein} г
                </span>
                <span className="rounded-md bg-white px-2.5 py-1 text-amber-700 shadow-sm">
                  Ж: {calculated.fat} г
                </span>
                <span className="rounded-md bg-white px-2.5 py-1 text-emerald-700 shadow-sm">
                  У: {calculated.carbs} г
                </span>
              </div>
            ) : (
              <span className="text-red-600">Введите вес больше 0 г</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
