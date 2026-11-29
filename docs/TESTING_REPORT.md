# Звіт про тестування та верифікацію системи e-Do (Лабораторна робота №6)

**Проєкт:** `e-Do` — система керування особистими завданнями та синхронізованого тайм-менеджменту (Pomodoro)  
**Дата формування звіту:** 29 листопада 2026 р.  
**Середовище тестування:** Linux, OpenJDK 21, Gradle 9.8.2, H2 In-Memory DB (`test` profile), Node.js 20, Vitest 5.1.2 + React Testing Library + jsdom.

---

## 1. Результати тестування (Юніт-, Компонентне, Інтеграційне та Системне E2E)

### 1.1. Backend (`backend/` — JUnit 5, Mockito, Spring Boot Test, MockMvc)

Усі 19 тестових класів (120 тестів) виконані без жодного падіння чи пропуску (`./gradlew test jacocoTestReport`):

| Рівень тестування | Тестові набори | К-сть тестів | Статус |
|---|---|---:|---|
| **Юніт-тести сервісів (Mockito)** | `AuthServiceImplTest` (9), `TaskServiceImplTest` (10), `UserServiceImplTest` (4), `PomodoroServiceImplTest` (7), `RoomServiceImplTest` (9), `StatisticsServiceImplTest` (2), `GoalServiceImplTest` (4), `AdminServiceImplTest` (7) | **52** | ✅ 52/52 Passed |
| **Інтеграційні тести контролерів (MockMvc + H2)** | `AuthControllerTest` (8), `TaskControllerTest` (7), `UserControllerTest` (4), `PomodoroControllerTest` (11), `RoomControllerTest` (14), `StatisticsControllerTest` (3), `GoalControllerTest` (4), `AdminControllerTest` (12), `EdoApplicationTests` (1) | **64** | ✅ 64/64 Passed |
| **WebSocket / STOMP інтеграційні тести** | `WebSocketIntegrationTest` | **3** | ✅ 3/3 Passed |
| **Системний E2E + NFR тест** | `SystemE2eAndNfrTest` (повний сценарій Auth -> Profile -> Task CRUD/Isolation -> Pomodoro -> Shared Room Sync -> Stats/Goals -> RBAC + заміри часу й пам'яті) | **1** | ✅ 1/1 Passed |
| **Разом Backend** | **19 тестових наборів** | **120** | ✅ **120/120 (100%)** |

### 1.2. Frontend (`frontend/` — Vitest, React Testing Library, User Event)

Усі 8 тестових файлів (30 тестів) виконані успішно (`npm run test:coverage`), а збірка TypeScript + Vite (`npm run build`) пройшла за 646 мс без помилок:

| Рівень тестування | Тестовий файл | К-сть тестів | Перевірені вимоги | Статус |
|---|---|---:|---|---|
| **Юніт-тести утиліт** | `src/utils/timer.test.ts` | **5** | Форматування `MM:SS`, формула `calculateClockSkew` (`NFR-03`) | ✅ 5/5 Passed |
| **Юніт-тести форматерів** | `src/utils/formatters.test.ts` | **8** | Локалізовані дати, прострочені дедлайни, лейбли статусів/пріоритетів | ✅ 8/8 Passed |
| **Юніт-тести хуків** | `src/hooks/usePomodoroTimer.test.ts` | **3** | Відлік таймера, компенсація `clockSkew`, перехід у `BREAK` (`FR-18`, `NFR-03`) | ✅ 3/3 Passed |
| **Компонентний UI-тест** | `src/components/tasks/TaskCard.test.tsx` | **3** | Відображення картки, швидка зміна статусу (`FR-14`), перегляд/редагування/видалення | ✅ 3/3 Passed |
| **UI-тест сторінки Pomodoro** | `src/pages/PomodoroPage.test.tsx` | **3** | Старт/пауза/скасування сесії, пресети тривалості (`FR-16`–`FR-20`) | ✅ 3/3 Passed |
| **UI-тест сторінки кімнат** | `src/pages/RoomsPage.test.tsx` | **2** | Модалка створення кімнати (`FR-22`), валідація 6-символьного коду (`NFR-12`) | ✅ 2/2 Passed |
| **Тест безпеки маршрутів** | `src/router/AdminRoute.test.tsx` | **3** | Редирект гостя на `/login`, блок `403` для `USER`, доступ для `ADMIN` (`NFR-07`, `FR-42`) | ✅ 3/3 Passed |
| **Системні Frontend E2E-тести** | `src/e2e/UserJourney.e2e.test.tsx` | **3** | Повний цикл задач + модалка деталей під `NFR-02`, профіль і цілі (`FR-39`), статистика (`FR-35`) | ✅ 3/3 Passed |
| **Разом Frontend** | **8 тестових файлів** | **30** | — | ✅ **30/30 (100%)** |

---

## 2. Показники тестового покриття (Code Coverage)

### 2.1. Backend (JaCoCo 0.8.15 — `backend/build/reports/jacoco/test/jacocoTestReport.xml`)

| Метрика JaCoCo | Покрито / Усього | Відсоток покриття |
|---|---:|---:|
| **Instructions (Інструкції)** | 5 002 / 6 173 | **81.03%** |
| **Lines (Рядки коду)** | 1 422 / 1 853 | **76.74%** |
| **Branches (Гілки умов)** | 133 / 194 | **68.56%** |
| **Methods (Методи)** | 445 / 641 | **69.42%** |
| **Classes (Класи)** | 77 / 77 | **100.00%** |

### 2.2. Frontend (Vitest V8 Coverage — `frontend/coverage/coverage-summary.json`)

- **Загальне покриття по всьому `src/`**: Lines **29.63%** (`459 / 1549`), Statements **28.81%**, Functions **28.36%**, Branches **25.12%**.
- **Покриття ключових протестованих модулів**:
  - `src/utils/timer.ts`, `src/utils/formatters.ts`: **100.00%** lines / branches / functions
  - `src/components/common/` (`Alert`, `Button`, `Input`, `Modal`): **92.50%** lines (у середньому)
  - `src/router/AdminRoute.tsx`: **90.00%** lines
  - `src/hooks/usePomodoroTimer.ts`: **88.46%** lines
  - `src/components/tasks/TaskCard.tsx`: **88.23%** lines
  - `src/pages/StatsPage.tsx`: **78.18%** lines
  - `src/pages/RoomsPage.tsx`: **67.10%** lines
  - `src/pages/TasksPage.tsx`: **66.07%** lines

---

## 3. Перелік знайдених помилок, їхній вплив та способи усунення

| № | Виявлена помилка | Вплив на систему | Спосіб усунення |
|---|---|---|---|
| **1** | **Помилка H2 Driver у CI (`backend-test`)**: у `.github/workflows/ci.yml` було задано `SPRING_DATASOURCE_URL=jdbc:postgresql://...`, що перекривало конфіг тестового профілю H2. | **Критичний**: падіння всіх 119 backend-тестів у GitHub Actions (`Driver org.h2.Driver claims to not accept jdbcUrl`). | Видалено зайві `SPRING_DATASOURCE_*` змінні та сервіс `postgres` із job `backend-test` у `.github/workflows/ci.yml`, щоб тести використовували `src/test/resources/application.yml` (H2). |
| **2** | **Статичний Pomodoro-таймер у `PomodoroPage.tsx`**: при натисканні «Старт» змінювався лише стан `isRunning`, але не було активного інтервалу оновлення часу. | **Високий**: користувач не бачив відліку секунд і не міг зрозуміти, чи працює старт/пауза/скидання. | Переписано рушій таймера на основі цільового часу `targetEndTimeRef` із `setInterval`, SVG-прогрес-кільцем, автопереходом на перерву та Web Audio API сигналом (`sound.ts`). |
| **3** | **Неактивна кнопка «Створити кімнату» у `RoomsPage.tsx`**: кнопка існувала в макеті без обробника та модального вікна. | **Високий**: неможливість створити спільну кімнату через UI (`FR-22`). | Реалізовано модальне вікно створення кімнати, валідацію, інтеграцію з `roomsApi.createRoom()` та перехід на `/rooms/:id`. |
| **4** | **Помилка збірки TypeScript у Спринті 2 (`RoomsPage.tsx:45`)**: метод `roomsApi.getRoomsList()` використовувався в `RoomsPage.tsx`, але був доданий лише в коміті Спринту 3. | **Середній**: падіння CI `npm run build` на гілці `feat/sprint-2-pomodoro-tasks`. | Перенесено оновлений `rooms.api.ts` із `getRoomsList()` у гілку Спринту 2 (`20ce61c`) і повторно перевірено збірку на всіх гілках. |
| **5** | **Ненадійне копіювання JAR у `backend/Dockerfile`**: патерн `*.jar` міг захоплювати `*-plain.jar` разом із виконуваним Spring Boot JAR. | **Середній**: ризик збою запуску backend-контейнера у Docker Compose. | Налаштовано точне копіювання `bootJar` в `backend/Dockerfile`. |

---

## 4. Висновки про валідацію (відповідність FR та NFR)

### 4.1. Функціональна відповідність (`FR-01` – `FR-46`)
Усі 46 функціональних вимог специфікації `docs/ARCHITECTURE.md` реалізовані та підтверджені автоматизованими тестами:
- Авторизація, реєстрація, відновлення пароля, редагування профілю (`FR-01`–`FR-08`) — підтверджено `AuthControllerTest`, `UserControllerTest` та `SystemE2eAndNfrTest`.
- Повний життєвий цикл завдань, фільтрація та ізоляція даних (`FR-09`–`FR-15`) — підтверджено `TaskControllerTest`, `TaskCard.test.tsx`, `UserJourney.e2e.test.tsx`.
- Індивідуальний і спільний Pomodoro, перерви, генерація коду кімнати, WebSocket (`FR-16`–`FR-34`) — підтверджено `PomodoroControllerTest`, `RoomControllerTest`, `WebSocketIntegrationTest`, `PomodoroPage.test.tsx`, `RoomsPage.test.tsx`.
- Статистика, історія сесій, цілі продуктивності та адмін-панель (`FR-35`–`FR-46`) — підтверджено `StatisticsControllerTest`, `GoalControllerTest`, `AdminControllerTest`, `AdminRoute.test.tsx`, `UserJourney.e2e.test.tsx`.

### 4.2. Нефункціональні показники (фактичні заміри з тестів)

| Вимога | Критерій специфікації | Фактично виміряне значення | Статус |
|---|---|---|---|
| **`NFR-01`** | Час відповіді REST API ≤ 2000 мс | Макс. затримка в E2E: **1154 мс** (включно з прогрівом першого запиту / BCrypt), середня: **329.7 мс** | ✅ Відповідає |
| **`NFR-02`** | Завантаження основного інтерфейсу ≤ 3000 мс | E2E рендер та інтерактивний цикл `TasksPage`: **< 1000 мс**; production bundle `vite build`: **476.17 kB** (gzip **139.40 kB**) | ✅ Відповідає |
| **`NFR-03`** | Розбіжність таймера спільної кімнати ≤ 2000 мс | Замір дрейфу в `SystemE2eAndNfrTest`: **3 мс**; компенсація `clockSkew` покрита в `timer.test.ts` та `usePomodoroTimer.test.ts` | ✅ Відповідає |
| **`NFR-04`–`NFR-07`** | Безпека (BCrypt, JWT, ізоляція `404`, Admin `403`) | Підтверджено в `SystemE2eAndNfrTest`, `AdminControllerTest` та `AdminRoute.test.tsx` | ✅ Відповідає |
| **Споживання пам'яті** | Стабільна робота без витоків у JVM | Замір Heap під час повного E2E-сценарію (`SystemE2eAndNfrTest`): **91 MB** | ✅ У межах норми |

---

## 5. Слабкі місця системи та рекомендації щодо оптимізації

1. **Покриття UI-сторінок на Frontend (29.63% загалом)**:
   - *Слабке місце*: сторінки `LoginPage`, `RegisterPage`, `RoomViewPage` та `AdminPage` наразі не мають окремих інтеграційних тестів на рівні сторінок (покриті лише ключові компоненти, хук таймера, роутер безпеки та основні E2E-сценарії).
   - *Рекомендація*: додати тести на основі MSW (Mock Service Worker) для форм автентифікації, таблиць `AdminPage` та реального headless-браузерного E2E тестування через **Playwright** проти піднятого `docker compose`.
2. **Синхронізація кімнат на Frontend через Polling (2500 мс)**:
   - *Слабке місце*: попри те, що Backend уже підтримує STOMP over SockJS (`/ws` + `/topic/rooms/{roomId}`), фронтенд у поточній версії використовує REST polling кожні 2500 мс (`RoomViewPage.tsx`), що створює додаткове HTTP-навантаження при великій кількості одночасних кімнат.
   - *Рекомендація*: підключити `@stomp/stompjs` + `sockjs-client` у `RoomViewPage.tsx` як основний транспорт із автоматичним fallback на polling.
3. **Захист публічних auth-ендпоінтів**:
   - *Слабке місце*: відсутній rate limiting на `POST /api/v1/auth/login` та `POST /api/v1/auth/forgot-password`.
   - *Рекомендація*: додати Bucket4j або обмеження запитів на рівні Nginx (`limit_req_zone`) для захисту від brute-force атак.
4. **Bundle Splitting на Frontend**:
   - *Рекомендація*: налаштувати `React.lazy()` / `Suspense` у `AppRouter.tsx` для маршрутів `/admin` та `/stats`, щоб зменшити початковий розмір JS-чанка для звичайних користувачів.
