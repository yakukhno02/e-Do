# e-Do — Система керування завданнями та синхронізованого тайм-менеджменту (Pomodoro)

Вебзастосунок для планування особистих завдань, індивідуального та командного фокусування за технікою Pomodoro, відстеження прогресу продуктивності та адміністрування системи.

---

## 1. Архітектура та технологічний стек

Проєкт побудований за клієнт-серверною архітектурою з чітким поділом відповідальності (Layered Architecture на Backend та компонентно-модульна SPA на Frontend) і дотриманням принципів **SOLID**:

- **Backend (`backend/`)**:
  - **Java 21 LTS**, **Spring Boot 3.3.5** (Spring Web, Spring Data JPA, Spring Security, Spring Validation, Spring WebSocket / STOMP)
  - **PostgreSQL 16** + міграції **Flyway** (`V1__init_schema.sql`)
  - **JWT (Stateless RFC 6750)** + **BCrypt** (фактор складності 12) для автентифікації та захисту даних
  - **JUnit 5 + Mockito + MockMvc + JaCoCo** для модульного, інтеграційного та системного тестування
- **Frontend (`frontend/`)**:
  - **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **React Router**, **Axios**
  - **Vitest + React Testing Library + jsdom** для юніт-, компонентного та UI E2E тестування
- **DevOps / Інтеграція**:
  - **Docker** та **Docker Compose** (контейнери `postgres-db`, `backend`, `frontend` з Nginx reverse proxy для `/api` та `/ws`)
  - **GitHub Actions CI** (`.github/workflows/ci.yml`) — автоматичний запуск тестів бекенду, тестів фронтенду та перевірка збірки

---

## 2. Структура проєкту

```text
e-do/
├── .github/workflows/
│   └── ci.yml                       # CI/CD пайплайн (Backend Test & Build, Frontend Test & Build)
├── backend/                         # Spring Boot сервіс (com.edo)
│   ├── Dockerfile                   # Multi-stage збірка JAR на Java 21
│   ├── build.gradle                 # Залежності Gradle + JaCoCo
│   └── src/
│       ├── main/java/com/edo/
│       │   ├── config/              # SecurityConfig, CorsConfig, WebSocketConfig
│       │   ├── controller/          # REST-контролери (Auth, User, Task, Pomodoro, Room, Stats, Goal, Admin)
│       │   ├── dto/                 # Request/Response DTO та WebSocket RoomUpdatedEvent
│       │   ├── entity/              # JPA-сутності (User, Task, Room, PomodoroSession, ProductivityGoal тощо)
│       │   ├── enums/               # UserRole, TaskStatus, TaskPriority, RoomStatus, SessionStatus тощо
│       │   ├── exception/           # Глобальний GlobalExceptionHandler (@ControllerAdvice)
│       │   ├── repository/          # Spring Data JPA репозиторії
│       │   ├── security/            # JwtTokenProvider, JwtAuthenticationFilter, UserDetailsService
│       │   ├── service/             # Інтерфейси та реалізації бізнес-логіки (impl/)
│       │   └── websocket/           # WebSocketAuthInterceptor для STOMP/SockJS
│       ├── main/resources/db/migration/
│       │   └── V1__init_schema.sql  # DDL схеми PostgreSQL
│       └── test/java/com/edo/       # Модульні, інтеграційні, WebSocket та E2E/NFR тести
├── frontend/                        # React + TypeScript SPA
│   ├── Dockerfile                   # Збірка Vite + Nginx
│   ├── nginx.conf                   # SPA fallback + proxy /api та /ws -> backend:8080
│   ├── package.json
│   ├── vitest.config.ts             # Конфігурація тестів та покриття Vitest
│   └── src/
│       ├── api/                     # Axios клієнт та модулі запитів з fallback-обробкою
│       ├── components/              # Загальні UI-компоненти, Navbar, Footer, модалки завдань
│       ├── context/                 # AuthContext
│       ├── hooks/                   # useAuth, usePomodoroTimer (синхронізація часу)
│       ├── layouts/                 # MainLayout, AuthLayout
│       ├── pages/                   # Сторінки: Home, Auth, Tasks, Pomodoro, Rooms, RoomView, Stats, Profile, Admin
│       ├── router/                  # AppRouter, PrivateRoute, PublicRoute, AdminRoute
│       ├── types/                   # TypeScript-контракти (1:1 з Backend DTO)
│       ├── utils/                   # timer.ts, formatters.ts, sound.ts (Web Audio API)
│       └── e2e/                     # Системні E2E сценарії фронтенду
├── docs/
│   ├── ARCHITECTURE.md              # Повна технічна специфікація системи
│   ├── TESTING_REPORT.md            # Звіт про тестування та верифікацію вимог (ЛР №6)
│   └── postman/                     # Postman-колекція для перевірки REST API
├── docker-compose.yml               # Оркестрація PostgreSQL, Backend та Frontend
├── .env.example                     # Шаблон змінних середовища
└── README.md
```

---

## 3. Команда, розподіл ролей та командна робота в Git

| Учасник | Роль у команді | Зона відповідальності та внесок |
|---|---|---|
| **Марія Якухно** (`yakukhno02`) | **Backend Developer** | Проєктування БД (Flyway `V1__init_schema.sql`), Spring Security + JWT, бізнес-логіка та REST API для автентифікації, профілю, завдань, індивідуального та спільного Pomodoro, статистики, цілей, адмін-панелі (`ADMIN` RBAC), STOMP WebSocket синхронізація, Postman-колекція, модульні (Mockito) та інтеграційні тести (`MockMvc`). |
| **Назар Цебринський** (`nazarii_dev`) | **Frontend Developer / QA / DevOps** | Ініціалізація React + TypeScript SPA, Axios API-клієнти, маршрутизація та захист роутів (`PrivateRoute`, `AdminRoute`), UI-сторінки (Tasks, Pomodoro з Web Audio API, Rooms + синхронізація `clockSkew`, Stats, Profile + Goals, Admin), юніт-/UI-/E2E-тести на Vitest + Testing Library, системні E2E/NFR-тести, `docker-compose.yml`, `Dockerfile` та GitHub Actions CI. |

### Підтвердження командної роботи в Git (GitHub Flow)
Розробка велася паралельно в окремих тематичних гілках (`feature branches`) із подальшим проходженням перевірок CI та код-рев'ю через **Pull Requests** перед злиттям у `main`:
- **Backend PRs (Марія)**: `feat/backend-core` (PR #1), `feat/tasks-api` (PR #3), `feat/user-profile-api` (PR #4), `feat/pomodoro-timer-api` (PR #5), `feat/shared-rooms-api` (PR #6), `feat/stats-and-goals-api` (PR #7), `feat/admin-api` (PR #8), `test/service-unit-tests` (PR #9), `feat/websocket-stomp` (PR #10).
- **Frontend & DevOps PRs (Назар)**: `feat/frontend-core` / `feat/sprint-1-frontend` (PR #2), `feat/sprint-2-pomodoro-tasks`, `feat/sprint-3-shared-rooms`, `feat/sprint-4-stats-admin`.

---

## 4. Налаштування та запуск інтегрованої системи

### Варіант A: Запуск через Docker Compose (рекомендовано для інтеграції)

1. Клонуйте репозиторій та створіть файл `.env` на основі `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Заповніть обов'язкові змінні у `.env`: `POSTGRES_PASSWORD`, `JWT_SECRET` (мінімум 32 символи), `SMTP_HOST`, `MAIL_FROM`.
2. Запустіть усі сервіси (`postgres-db`, `backend`, `frontend`):
   ```bash
   docker compose up --build -d
   ```
3. Застосунок буде доступний:
   - **Frontend (Nginx SPA + Reverse Proxy)**: `http://localhost` (порт `80`)
   - **Backend REST API**: `http://127.0.0.1:8080/api/v1`
   - **PostgreSQL 16**: `127.0.0.1:5432` (БД `edo_db`)

### Варіант B: Локальний запуск для розробки (Dev mode)

1. **База даних PostgreSQL** (через Docker або локальний інстанс на порту `5432`):
   ```bash
   docker compose up -d postgres-db
   ```
2. **Backend (Spring Boot)**:
   ```bash
   cd backend
   ./gradlew bootRun
   ```
3. **Frontend (Vite Dev Server з proxy `/api` та `/ws` -> `localhost:8080`)**:
   ```bash
   cd frontend
   npm ci
   npm run dev
   ```
   Інтерфейс відкриється за адресою `http://localhost:5173`.

### Запуск тестів та збірки

- **Backend (JUnit 5 + Mockito + MockMvc + E2E + JaCoCo покриття)**:
  ```bash
  cd backend
  ./gradlew test jacocoTestReport
  ```
- **Frontend (Vitest + React Testing Library + E2E + Coverage + TypeScript build)**:
  ```bash
  cd frontend
  npm run test:coverage
  npm run build
  ```

---

## 5. Виконання функціональних та нефункціональних вимог

### Функціональні вимоги (`FR-01` – `FR-46`)

| Модуль | Вимоги | Реалізація |
|---|---|---|
| **Автентифікація та профіль** | `FR-01` – `FR-08` | Публічна стартова сторінка, реєстрація, JWT-вхід, відновлення пароля через токен (`forgot-password`/`reset-password`), вихід, перегляд та редагування профілю (`PUT /api/v1/users/me`). |
| **Керування завданнями** | `FR-09` – `FR-15` | Повний CRUD завдань, перегляд деталей у модалці, швидка зміна статусу (`TODO`, `IN_PROGRESS`, `DONE`), фільтрація за статусом і пріоритетом (`LOW`, `MEDIUM`, `HIGH`). |
| **Індивідуальний Pomodoro** | `FR-16` – `FR-21` | Налаштування тривалості фокусу (1–120 хв) та перерви (1–60 хв), реальний відлік часу з прогрес-кільцем, звукове сповіщення (Web Audio API), автоматичний перехід на перерву, дострокове скасування. |
| **Спільні кімнати та синхронізація** | `FR-22` – `FR-34` | Створення кімнат із 6-символьним кодом (без `0, O, 1, I`), приєднання за кодом, список учасників, переходи `WAITING -> ACTIVE -> BREAK -> WAITING`, спільний старт/стоп/вихід, polling 2500 мс із компенсацією `clockSkew` та STOMP WebSocket (`/ws`). |
| **Статистика та цілі** | `FR-35` – `FR-41` | Агрегована статистика (завершені Pomodoro, хвилини фокусу, спільні сесії), пагінована історія сесій, встановлення та відстеження прогресу денних і тижневих цілей. |
| **Адміністрування** | `FR-42` – `FR-46` | Рольовий доступ `ADMIN` (`/admin`, `AdminRoute`), перегляд та видалення користувачів і спільних кімнат із каскадним збереженням історії. |

### Нефункціональні вимоги (`NFR-01` – `NFR-19`)

- **`NFR-01`, `NFR-02`**: Час відповіді REST API ≤ 2 с, завантаження основного UI ≤ 3 с (підтверджено системними E2E-тестами — див. [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md)).
- **`NFR-03`**: Синхронізація таймера спільної кімнати з точністю ≤ 2 с через формулу серединної затримки `(t0 + t1) / 2` та `serverTime`.
- **`NFR-04` – `NFR-08`**: Хешування паролів `BCrypt`, обов'язкова JWT-авторизація, ізоляція даних користувачів (чужі ресурси повертають `404`), `@PreAuthorize("hasRole('ADMIN')")` (`403` для `USER`).
- **`NFR-09`, `NFR-10`, `NFR-11`**: Адаптивна верстка Tailwind CSS від 360 px без горизонтального прокручування; доступ до всіх модулів за ≤ 2 кліки.
- **`NFR-12`, `NFR-14`, `NFR-18`, `NFR-19`**: Стандартизований JSON-формат помилок `ApiErrorResponse` (`400`, `401`, `403`, `404`, `409`) з валідаційними повідомленнями в UI.
- **`NFR-13`, `NFR-16`, `NFR-17`**: Збереження стану в PostgreSQL (`volume` у Docker Compose), сувора багатошарова архітектура, модульні та інтеграційні тести.
