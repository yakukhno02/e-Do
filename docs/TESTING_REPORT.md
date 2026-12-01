# Звіт про тестування та верифікацію системи e-Do (Лабораторна робота №6)

**Проєкт:** `e-Do` — система керування особистими завданнями та синхронізованого тайм-менеджменту (Pomodoro)  
**Репозиторій:** [github.com/yakukhno02/e-Do](https://github.com/yakukhno02/e-Do)  
**Каталоги з тестами:** [Backend Tests](https://github.com/yakukhno02/e-Do/tree/main/backend/src/test/java/com/edo) · [Frontend Tests](https://github.com/yakukhno02/e-Do/tree/main/frontend/src) · [CI Pipeline](https://github.com/yakukhno02/e-Do/blob/main/.github/workflows/ci.yml) · [Postman Collection](https://github.com/yakukhno02/e-Do/tree/main/docs/postman)  
**Дата формування звіту:** 1 грудня 2026 р.  
**Середовище тестування:** OpenJDK 21, Gradle 9.8.2, H2 In-Memory DB (`test` profile), Node.js / Vitest 5.1.2 + React Testing Library + jsdom, а також інтегрований стек у Docker Compose (`PostgreSQL 16`, `Spring Boot 3.3.5`, `React 19 + Nginx` на `http://localhost`).

---

## 1. Результати тестування (Юніт-, Компонентне, Інтеграційне та Системне E2E)

### 1.1. Backend (`backend/` — JUnit 5, Mockito, Spring Boot Test, MockMvc)

Усі 19 тестових класів (120 тестів) виконані без жодного падіння чи пропуску (`./gradlew test jacocoTestReport`):

| Рівень тестування | Тестові набори | К-сть тестів | Статус |
|---|---|---:|---|
| **Юніт-тести сервісів (Mockito)** | [`AuthServiceImplTest`](../backend/src/test/java/com/edo/service/impl/AuthServiceImplTest.java) (9), [`TaskServiceImplTest`](../backend/src/test/java/com/edo/service/impl/TaskServiceImplTest.java) (10), [`UserServiceImplTest`](../backend/src/test/java/com/edo/service/impl/UserServiceImplTest.java) (4), [`PomodoroServiceImplTest`](../backend/src/test/java/com/edo/service/impl/PomodoroServiceImplTest.java) (7), [`RoomServiceImplTest`](../backend/src/test/java/com/edo/service/impl/RoomServiceImplTest.java) (9), [`StatisticsServiceImplTest`](../backend/src/test/java/com/edo/service/impl/StatisticsServiceImplTest.java) (2), [`GoalServiceImplTest`](../backend/src/test/java/com/edo/service/impl/GoalServiceImplTest.java) (4), [`AdminServiceImplTest`](../backend/src/test/java/com/edo/service/impl/AdminServiceImplTest.java) (7) | **52** | ✅ 52/52 Passed |
| **Інтеграційні тести контролерів (MockMvc + H2)** | [`AuthControllerTest`](../backend/src/test/java/com/edo/controller/AuthControllerTest.java) (8), [`TaskControllerTest`](../backend/src/test/java/com/edo/controller/TaskControllerTest.java) (7), [`UserControllerTest`](../backend/src/test/java/com/edo/controller/UserControllerTest.java) (4), [`PomodoroControllerTest`](../backend/src/test/java/com/edo/controller/PomodoroControllerTest.java) (11), [`RoomControllerTest`](../backend/src/test/java/com/edo/controller/RoomControllerTest.java) (14), [`StatisticsControllerTest`](../backend/src/test/java/com/edo/controller/StatisticsControllerTest.java) (3), [`GoalControllerTest`](../backend/src/test/java/com/edo/controller/GoalControllerTest.java) (4), [`AdminControllerTest`](../backend/src/test/java/com/edo/controller/AdminControllerTest.java) (12), [`EdoApplicationTests`](../backend/src/test/java/com/edo/EdoApplicationTests.java) (1) | **64** | ✅ 64/64 Passed |
| **WebSocket / STOMP інтеграційні тести** | [`WebSocketIntegrationTest`](../backend/src/test/java/com/edo/websocket/WebSocketIntegrationTest.java) | **3** | ✅ 3/3 Passed |
| **Системний E2E + NFR тест** | [`SystemE2eAndNfrTest`](../backend/src/test/java/com/edo/SystemE2eAndNfrTest.java) (повний сценарій Auth -> Profile -> Task CRUD/Isolation -> Pomodoro -> Shared Room Sync -> Stats/Goals -> RBAC + заміри часу й пам'яті) | **1** | ✅ 1/1 Passed |
| **Разом Backend** | **19 тестових наборів** | **120** | ✅ **120/120 (100%)** |

### 1.2. Frontend (`frontend/` — Vitest, React Testing Library, User Event)

Усі 8 тестових файлів (31 тест) виконані успішно (`npm run test:coverage`), а збірка TypeScript + Vite (`npm run build`) пройшла за 1.28 с без помилок:

| Рівень тестування | Тестовий файл | К-сть тестів | Перевірені вимоги | Статус |
|---|---|---:|---|---|
| **Юніт-тести утиліт** | [`src/utils/timer.test.ts`](../frontend/src/utils/timer.test.ts) | **5** | Форматування `MM:SS`, формула `calculateClockSkew` (`NFR-03`) | ✅ 5/5 Passed |
| **Юніт-тести форматерів** | [`src/utils/formatters.test.ts`](../frontend/src/utils/formatters.test.ts) | **8** | Локалізовані дати, прострочені дедлайни, лейбли статусів/пріоритетів | ✅ 8/8 Passed |
| **Юніт-тести хуків** | [`src/hooks/usePomodoroTimer.test.ts`](../frontend/src/hooks/usePomodoroTimer.test.ts) | **3** | Відлік таймера, компенсація `clockSkew`, перехід у `BREAK` (`FR-18`, `NFR-03`) | ✅ 3/3 Passed |
| **Компонентний UI-тест** | [`src/components/tasks/TaskCard.test.tsx`](../frontend/src/components/tasks/TaskCard.test.tsx) | **3** | Відображення картки, швидка зміна статусу (`FR-14`), перегляд/редагування/видалення | ✅ 3/3 Passed |
| **UI-тест сторінки Pomodoro** | [`src/pages/PomodoroPage.test.tsx`](../frontend/src/pages/PomodoroPage.test.tsx) | **4** | Старт/пауза/продовження/скасування сесії, збереження залишку часу, пресети тривалості (`FR-16`–`FR-20`) | ✅ 4/4 Passed |
| **UI-тест сторінки кімнат** | [`src/pages/RoomsPage.test.tsx`](../frontend/src/pages/RoomsPage.test.tsx) | **2** | Модалка створення кімнати (`FR-22`), валідація 6-символьного коду (`NFR-12`) | ✅ 2/2 Passed |
| **Тест безпеки маршрутів** | [`src/router/AdminRoute.test.tsx`](../frontend/src/router/AdminRoute.test.tsx) | **3** | Редирект гостя на `/login`, блок `403` для `USER`, доступ для `ADMIN` (`NFR-07`, `FR-42`) | ✅ 3/3 Passed |
| **Системні Frontend E2E-тести** | [`src/e2e/UserJourney.e2e.test.tsx`](../frontend/src/e2e/UserJourney.e2e.test.tsx) | **3** | Повний цикл задач + модалка деталей під `NFR-02`, профіль і цілі (`FR-39`), статистика (`FR-35`) | ✅ 3/3 Passed |
| **Разом Frontend** | **8 тестових файлів** | **31** | — | ✅ **31/31 (100%)** |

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

- **Загальне покриття по всьому `src/`**: Lines **30.43%** (`494 / 1623`), Statements **29.53%** (`513 / 1737`), Functions **29.05%** (`104 / 358`), Branches **25.29%** (`257 / 1016`).
- **Покриття ключових протестованих модулів**:
  - `src/utils/timer.ts`, `src/utils/formatters.ts`: **100.00%** lines / branches / functions
  - `src/components/common/` (`Alert`, `Button`, `Input`, `Modal`): **92.50%** lines (у середньому)
  - `src/router/AdminRoute.tsx`: **90.00%** lines
  - `src/hooks/usePomodoroTimer.ts`: **88.46%** lines
  - `src/components/tasks/TaskCard.tsx`: **88.23%** lines
  - `src/pages/StatsPage.tsx`: **78.18%** lines
  - `src/pages/RoomsPage.tsx`: **67.10%** lines
  - `src/pages/TasksPage.tsx`: **66.07%** lines
  - `src/pages/PomodoroPage.tsx`: **54.06%** lines
  - `src/pages/ProfilePage.tsx`: **54.05%** lines

---

## 3. Перелік знайдених помилок, їхній вплив та способи усунення

| № | Виявлена помилка | Вплив на систему | Спосіб усунення |
|---|---|---|---|
| **1** | **Помилка H2 Driver у CI (`backend-test`)**: у [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) було задано `SPRING_DATASOURCE_URL=jdbc:postgresql://...`, що перекривало конфіг тестового профілю H2. | **Критичний**: падіння всіх backend-тестів у GitHub Actions (`Driver org.h2.Driver claims to not accept jdbcUrl`). | Видалено зайві `SPRING_DATASOURCE_*` змінні та сервіс `postgres` із job `backend-test` у [`.github/workflows/ci.yml`](../.github/workflows/ci.yml), щоб тести використовували [`src/test/resources/application.yml`](../backend/src/test/resources/application.yml) (H2). |
| **2** | **Статичний Pomodoro-таймер у `PomodoroPage.tsx`**: при натисканні «Старт» змінювався лише стан `isRunning`, але не було активного інтервалу оновлення часу. | **Високий**: користувач не бачив відліку секунд і не міг зрозуміти, чи працює старт/пауза/скидання. | Переписано рушій таймера на основі цільового часу `targetEndTimeRef` із `setInterval`, SVG-прогрес-кільцем, автопереходом на перерву та Web Audio API сигналом (`sound.ts`). |
| **3** | **Неактивна кнопка «Створити кімнату» у `RoomsPage.tsx`**: кнопка існувала в макеті без обробника та модального вікна. | **Високий**: неможливість створити спільну кімнату через UI (`FR-22`). | Реалізовано модальне вікно створення кімнати, валідацію, інтеграцію з `roomsApi.createRoom()` та перехід на `/rooms/:id`. |
| **4** | **Помилка збірки TypeScript у Спринті 2 (`RoomsPage.tsx:45`)**: метод `roomsApi.getRoomsList()` використовувався в `RoomsPage.tsx`, але був доданий лише в коміті Спринту 3. | **Середній**: падіння CI `npm run build` на гілці `feat/sprint-2-pomodoro-tasks`. | Перенесено оновлений `rooms.api.ts` із `getRoomsList()` у гілку Спринту 2 (`20ce61c`) і повторно перевірено збірку на всіх гілках. |
| **5** | **Ненадійне копіювання JAR у `backend/Dockerfile`**: патерн `*.jar` міг захоплювати `*-plain.jar` разом із виконуваним Spring Boot JAR. | **Середній**: ризик збою запуску backend-контейнера у Docker Compose. | Налаштовано точне копіювання `bootJar` в [`backend/Dockerfile`](../backend/Dockerfile). |
| **6** | **Відсутні виклики REST API на сторінці Pomodoro (scaffold-заглушка) та розсинхрон при паузі**: ранній екран Pomodoro не відправляв запити до `/api/v1/pomodoro/*`. | **Високий**: індивідуальні фокус-сесії не зберігалися в БД і не потрапляли до статистики. | Підключено `pomodoroApi.start/complete/cancel` у [`PomodoroPage.tsx`](../frontend/src/pages/PomodoroPage.tsx) із збереженням `sessionId`, синхронізацією стану паузи/скидання та перевірено через Network і PostgreSQL у Docker. |

---

## 4. Висновки про валідацію (відповідність FR та NFR)

### 4.1. Функціональна відповідність (`FR-01` – `FR-46`)
Усі 46 функціональних вимог специфікації [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) реалізовані та підтверджені автоматизованими тестами й ручною інтеграційною перевіркою:
- Авторизація, реєстрація, відновлення пароля, редагування профілю (`FR-01`–`FR-08`) — підтверджено `AuthControllerTest`, `UserControllerTest`, `SystemE2eAndNfrTest` та ручною перевіркою в Docker.
- Повний життєвий цикл завдань, фільтрація та ізоляція даних (`FR-09`–`FR-15`) — підтверджено `TaskControllerTest`, `TaskCard.test.tsx`, `UserJourney.e2e.test.tsx`.
- Індивідуальний і спільний Pomodoro, перерви, генерація коду кімнати, WebSocket (`FR-16`–`FR-34`) — підтверджено `PomodoroControllerTest`, `RoomControllerTest`, `WebSocketIntegrationTest`, `PomodoroPage.test.tsx`, `RoomsPage.test.tsx` і багатокористувацьким тестом у двох вікнах.
- Статистика, історія сесій, цілі продуктивності та адмін-панель (`FR-35`–`FR-46`) — підтверджено `StatisticsControllerTest`, `GoalControllerTest`, `AdminControllerTest`, `AdminRoute.test.tsx`, `UserJourney.e2e.test.tsx` і перевіркою під роллю `ADMIN`.

### 4.2. Нефункціональні показники (`NFR-01` – `NFR-19`)

| Вимога | Критерій специфікації | Фактичні результати перевірки | Статус |
|---|---|---|---|
| **`NFR-01`** | Час відповіді REST API ≤ 2000 мс | Макс. затримка в E2E: **1064 мс** (включно з прогрівом першого запиту / BCrypt), середня: **465.3 мс**; у Docker DevTools Network — в межах норми | ✅ Відповідає |
| **`NFR-02`** | Завантаження основного інтерфейсу ≤ 3000 мс | E2E рендер `TasksPage`: **< 1000 мс**; production bundle `vite build`: **477.61 kB** (gzip **139.89 kB**) | ✅ Відповідає |
| **`NFR-03`** | Розбіжність таймера спільної кімнати ≤ 2000 мс | Замір дрейфу в `SystemE2eAndNfrTest`: **3 мс**; компенсація `clockSkew` покрита в `timer.test.ts` та `usePomodoroTimer.test.ts`; підтверджено у 2 вікнах | ✅ Відповідає |
| **`NFR-04`–`NFR-08`** | Безпека (BCrypt, JWT, ізоляція `404`, Admin `403`, приватність кімнат) | Підтверджено в `SystemE2eAndNfrTest`, `RoomControllerTest`, `AdminControllerTest`, `AdminRoute.test.tsx` та в Docker (`403` для `USER`, `200/204` для `ADMIN`) | ✅ Відповідає |
| **`NFR-09`, `NFR-10`** | Адаптив від `360 px` без горизонтального скролу | Перевірено вручну у DevTools (`360 px` мобільне компонування та `768+ px` десктоп) на основних сторінках — горизонтальне прокручування відсутнє | ✅ Відповідає |
| **`NFR-11`, `NFR-12`** | Доступ ≤ 2 переходи, зрозумілі повідомлення про помилки | Перевірено навігацію через `Navbar` (1 клік на десктопі / 2 на мобільному) та UI-алерти при некоректних формах / кодах кімнат | ✅ Відповідає |
| **`NFR-13`** | Збереження даних після рестарту backend | Перевірено в Docker Compose (`docker compose restart backend`): профіль, задачі, сесії, цілі та кімнати зберігаються у `PostgreSQL 16` | ✅ Відповідає |
| **`NFR-14`, `NFR-18`, `NFR-19`** | Стійкість до битих запитів, JSON та стандартні HTTP-коди | Підтверджено `GlobalExceptionHandler` та контролерними MockMvc-тестами (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`) | ✅ Відповідає |
| **`NFR-15`** | Кросбраузерність (Chrome, Firefox, Safari) | Пройдено ручне тестування в **Chrome, Safari та Firefox** на піднятому `http://localhost` | ✅ Відповідає |
| **`NFR-16`, `NFR-17`** | Шарова архітектура і тестованість сервісів | Пакетний поділ (`controller/service/repository/entity/dto/security/exception`) + 52 ізольовані Mockito-тести сервісів | ✅ Відповідає |
| **Споживання пам'яті** | Стабільна робота без витоків у JVM | Замір Heap під час повного E2E-сценарію (`SystemE2eAndNfrTest`): **81 MB** | ✅ У межах норми |

### 4.3. Ручна інтеграційна перевірка у Docker Compose (`http://localhost`)
1. **Багатокористувацькі спільні кімнати (`FR-22`–`FR-33`, `NFR-03`)**: перевірено одночасно у двох ізольованих вікнах браузера (звичайне вікно + Інкогніто під двома різними акаунтами) — створення кімнати, вхід за 6-символьним кодом, відображення учасників, синхронний запуск/перерва/зупинка та коректний вихід.
2. **Рольовий доступ `ADMIN` (`FR-42`–`FR-46`, `NFR-07`)**: підтверджено блокування `/admin` (`403`) для ролі `USER` та повну працездатність адмін-панелі (перегляд і видалення користувачів та кімнат) після призначення ролі `ADMIN` у `PostgreSQL`.
3. **Надійність і сумісність (`NFR-09`–`NFR-13`, `NFR-15`)**: перевірено збереження стану в БД після `docker compose restart backend`, верстку при ширині `360 px` без горизонтального скролу та роботу в Chrome, Safari і Firefox.

---

## 5. Слабкі місця системи та рекомендації щодо оптимізації

1. **Покриття UI-сторінок на Frontend (30.43% загалом)**:
   - *Слабке місце*: сторінки `LoginPage`, `RegisterPage`, `RoomViewPage` та `AdminPage` наразі не мають окремих інтеграційних тестів на рівні сторінок (покриті лише ключові компоненти, хук таймера, роутер безпеки та основні E2E-сценарії).
   - *Рекомендація*: додати тести на основі MSW (Mock Service Worker) для форм автентифікації, таблиць `AdminPage` та реального headless-браузерного E2E тестування через **Playwright** проти піднятого `docker compose`.
2. **Синхронізація кімнат на Frontend через Polling (2500 мс)**:
   - *Слабке місце*: попри те, що Backend уже підтримує STOMP over SockJS (`/ws` + `/topic/rooms/{roomId}`), фронтенд у поточній версії використовує REST polling кожні 2500 мс (`RoomViewPage.tsx`), що створює додаткове HTTP-навантаження при великій кількості одночасних кімнат.
   - *Рекомендація*: підключити `@stomp/stompjs` + `sockjs-client` у `RoomViewPage.tsx` як основний транспорт із автоматичним fallback на polling.
3. **Захист публічних auth-ендпоінтів**:
   - *Слабке місце*: відсутній rate limiting на `POST /api/v1/auth/login` та `POST /api/v1/auth/forgot-password`.
   - *Рекомендація*: додати Bucket4j або обмеження запитів на рівні Nginx (`limit_req_zone`) для захисту від brute-force атак.
4. **Поведінка `localStorage` fallback та локальної паузи на Frontend**:
   - *Слабке місце*: модулі `frontend/src/api/*.ts` при `404` або недоступності сервера переходять на локальний кеш у `localStorage`, що може маскувати мережеві помилки під час дебагу; в індивідуальному Pomodoro пауза та вибір завдання працюють лише на рівні UI без фіксації на бекенді.
   - *Рекомендація*: обмежити `localStorage` fallback лише demo-режимом (або вимикати за env-прапорцем у production).
5. **Bundle Splitting на Frontend**:
   - *Рекомендація*: налаштувати `React.lazy()` / `Suspense` у `AppRouter.tsx` для маршрутів `/admin` та `/stats`, щоб зменшити початковий розмір JS-чанка для звичайних користувачів.

---

## 6. Інструкція із запуску автоматизованих тестів і перегляду звітів

### 6.1. Клонування репозиторію
```bash
git clone https://github.com/yakukhno02/e-Do.git
cd e-Do
```

### 6.2. Запуск тестів Backend (Java 21 + Gradle + H2)
Додатково підіймати PostgreSQL **не потрібно** — тести використовують ізольовану in-memory БД H2 ([`application.yml`](../backend/src/test/resources/application.yml)):

```bash
cd backend

# Усі 120 тестів (unit, MockMvc integration, WebSocket, E2E + NFR) і генерація звіту JaCoCo
./gradlew test jacocoTestReport
```

Вибіркові запуски:
```bash
# Лише системний E2E + NFR тест із виведенням замірів у консоль
./gradlew test --tests com.edo.SystemE2eAndNfrTest --rerun-tasks --info

# Лише WebSocket-тести або окремий сервіс/контролер
./gradlew test --tests com.edo.websocket.WebSocketIntegrationTest
./gradlew test --tests "com.edo.service.impl.*"
```

Згенеровані HTML-звіти:
- Результати тестів Gradle: `backend/build/reports/tests/test/index.html`
- Покриття коду JaCoCo: `backend/build/reports/jacoco/test/html/index.html`

### 6.3. Запуск тестів Frontend (Node.js 20+ / Vitest + Coverage)
```bash
cd frontend

# Встановлення залежностей (потрібно один раз)
npm ci

# Швидкий запуск усіх 31 тесту
npm test

# Запуск тестів зі звітом покриття V8
npm run test:coverage

# Перевірка типізації TypeScript та production-збірка Vite
npm run build
```

Згенеровані звіти покриття:
- HTML-звіт Vitest V8: `frontend/coverage/index.html`
- JSON-зведення: `frontend/coverage/coverage-summary.json`

### 6.4. Автоматичний запуск у CI/CD (GitHub Actions)
При кожному `push` у `main` / `feat/**` та кожному Pull Request у `main` автоматично виконується пайплайн [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) (посилання: [GitHub Actions](https://github.com/yakukhno02/e-Do/actions)):
- `backend-test`: `./gradlew test --no-daemon` та `./gradlew bootJar -x test --no-daemon` (JDK 21);
- `frontend-check`: `npm ci`, `npm test` та `npm run build` (Node.js 22).

### 6.5. Інтеграційна та API-перевірка у Docker Compose
```bash
cp .env.example .env
docker compose up -d --build
```
- Вебзастосунок: `http://localhost`
- REST API (Swagger / Postman): `http://127.0.0.1:8080/api/v1` (колекція тестів у [`docs/postman/`](./postman))
