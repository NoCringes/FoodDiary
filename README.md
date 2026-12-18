# FoodDiary — Дневник питания и контроля КБЖУ

## Назначение
Веб-платформа для учёта питания и контроля КБЖУ. Помогает автоматически рассчитывать суточную норму калорий и макронутриентов, искать продукты через внешнюю базу Open Food Facts с кэшированием в PostgreSQL, вести дневник приёмов пищи и анализировать статистику по дням.

## Основные возможности
- **Аутентификация (JWT + BCrypt):** регистрация и вход пользователей.
- **Профиль и норма КБЖУ:** хранение параметров пользователя (вес, рост, возраст, пол, цель, уровень активности) и расчёт суточной нормы по формуле
- **Для мужчин:** BMR = 10 × масса (кг) + 6,25 × рост (см) − 5 × возраст (лет) + 5. 
- **Для женщин:** BMR = 10 × масса (кг) + 6,25 × рост (см) − 5 × возраст (лет) − 161.

- **Уровень физической активности	Коэффициент PAL**
- Практически полное отсутствие физической активности (сидячий образ жизни)	1,2
- Низкий уровень (лёгкие тренировки 1–3 раза в неделю)	1,375
- Средний уровень (тренировки 3–5 раз в неделю)	1,55
- Уровень активности выше среднего (интенсивные тренировки почти каждый день)	1,725
- Высокий уровень (очень интенсивные тренировки или физическая работа)	1,9

- **Поиск продуктов и кэширование:** поиск в локальном кэше PostgreSQL с автоматическим обращением к **Open Food Facts API** при отсутствии данных и отображением источника ответа (`cache` / `openfoodfacts`).
- **Калькулятор порции и дневник питания:** пересчёт КБЖУ под произвольный вес порции, добавление, редактирование веса и удаление записей за выбранную дату.
- **Аналитика:** графики динамики калорий по дням относительно суточной нормы и баланс БЖУ за выбранный период.

## Технологии
- **Backend:** ASP.NET Core (.NET 10), Entity Framework Core, PostgreSQL, JWT Bearer, BCrypt, Swagger (OpenAPI).
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons.
- **Инфраструктура:** Docker, Amvera (Backend + PostgreSQL), Netlify (Frontend).

## Локальный запуск

### 1. Backend
1. Настройте строку подключения к PostgreSQL в `FoodDiary/FoodDiary/appsettings.Development.json` (или через `dotnet user-secrets`).
2. Примените миграции:
   ```bash
   dotnet ef database update --project FoodDiary/FoodDiary/FoodDiary.csproj
   ```
3. Запустите API:
   ```bash
   dotnet run --project FoodDiary/FoodDiary/FoodDiary.csproj
   ```

### 2. Frontend
1. Перейдите в папку `frontend`:
   ```bash
   cd frontend
   npm install
   ```
2. При необходимости создайте `frontend/.env.local` (см. `frontend/.env.example`) с адресом локального API, например `VITE_API_URL=http://localhost:5254/api`.
3. Запустите dev-сервер:
   ```bash
   npm run dev
   ```

## Развёртывание
- **Backend (Amvera):** [https://fooddiary-karasenko-daniil.msk1.amvera.tech](https://fooddiary-karasenko-daniil.msk1.amvera.tech)
- **Swagger:** [https://fooddiary-karasenko-daniil.msk1.amvera.tech/swagger](https://fooddiary-karasenko-daniil.msk1.amvera.tech/swagger)
- **Frontend (Netlify):** настроен через корневой `netlify.toml` (`base = "frontend"`, `command = "npm run build"`, `publish = "dist"`).
