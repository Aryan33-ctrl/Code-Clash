# CodeClash — System Design & Engineering Architecture

> **Scope & Verification Note:** This document describes the **actual implemented codebase** in this repository. Where dependencies or comments reference planned or unused infrastructure (most notably **BullMQ** and a **Socket.IO Redis adapter**), those gaps are explicitly identified. Section 11 separates directly verified behaviors from runtime paths that require external services.

---

## 1. System Overview

CodeClash is a multiplayer competitive coding and DSA practice platform built as a **modular monolith**:

- **Frontend SPA** (`frontend/`): React 18, Vite 6, Tailwind CSS, Monaco Editor (`@monaco-editor/react`), Zustand state stores, Axios HTTP client, and `socket.io-client`.
- **Backend API & Real-Time Server** (`backend/`): Node.js (>=20 ESM), Express 4, Socket.IO 4, Mongoose 9, Zod 4, Argon2, JWT (`jsonwebtoken`), Pino logging, and `express-rate-limit`.
- **Primary Persistence**: MongoDB (`mongo:7` in `docker-compose.yml`), storing users, sessions, rooms, contests, matches, problems, and submissions.
- **In-Memory / Cache Store**: Redis (`redis:7-alpine` in `docker-compose.yml`, connected via `ioredis`), used for access-token JTI revocation blacklisting and readiness checks, with an in-memory `Map` fallback when Redis is unavailable.
- **External Integrations**:
  - **Code Execution**: `OnlineCompiler.io` (preferred when `ONLINE_COMPILER_API_KEY` is set) -> `Judge0 CE` (when `JUDGE0_API_KEY` is set) -> deterministic development `mockJudge`.
  - **AI Problem Generation**: Google Gemini `generateContent` API (`GEMINI_API_KEY`), with automatic fallback to the 150-problem curated DSA bank (`backend/src/data/curatedProblems.js`).
  - **Email Delivery**: Nodemailer SMTP (`backend/src/services/email.service.js`) for 6-digit signup verification codes.

### High-Level Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend SPA (React + Vite + Zustand)"]
        UI["Pages & Components\n(LobbyPage, ArenaPage, CodingWorkspace)"]
        Stores["Zustand Stores\n(authStore, roomStore, matchStore)"]
        Axios["Axios Client\n(frontend/src/lib/api.js)"]
        SockClient["Socket.IO Client\n(frontend/src/lib/socket.js)"]
        UI --> Stores
        Stores --> Axios
        Stores --> SockClient
    end

    subgraph Server["Backend Node.js Process (backend/src/server.js)"]
        Express["Express App\n(app.js: Helmet, CORS, Sanitize, RateLimit)"]
        Routes["REST Routes\n(/api/auth, /rooms, /contests, /matches, /problems, /host, /admin, /friends, /stats, /health)"]
        Services["Domain Services\n(auth, room, contest, hostContest, match, problem, judge, driverWrapper, aiQuestionGenerator)"]
        Timers["In-Memory Match Timers\n(Map of setTimeout in match.service.js)"]
        SockSrv["Socket.IO Server\n(socket/index.js)"]
        Express --> Routes --> Services
        Services --> Timers
        Services -.->|"emitToRoom / getIo"| SockSrv
        SockSrv --> Services
    end

    subgraph Data["Data & External Services"]
        Mongo[("MongoDB\n(10 Mongoose Models)")]
        Redis[("Redis\n(Revoked JTI Blacklist + Ping)")]
        Exec["External Judge API\n(OnlineCompiler.io / Judge0 CE / Mock)"]
        Gemini["Google Gemini API"]
        SMTP["SMTP Server (Nodemailer)"]
    end

    Axios -->|"HTTP /api/*"| Express
    SockClient <-->|"WebSocket /socket.io"| SockSrv
    Services --> Mongo
    Services --> Redis
    Services --> Exec
    Services --> Gemini
    Services --> SMTP
```

### Architectural Reality Check (Implemented vs. Declared)

| Component | Declared / Commented | Actual Implementation in Code |
|---|---|---|
| **BullMQ** | Listed in `backend/package.json` (`bullmq@^5.25.5`); referenced in `backend/src/config/redis.js` comments | **Not imported or used anywhere.** Match transitions use in-memory `setTimeout` (`scheduled` Map in `backend/src/services/match.service.js`). Code judging runs synchronously inside HTTP request handlers (`submitCode`, `submitContestCode`, `submitPracticeProblem`). |
| **Redis** | Referenced in `backend/src/config/redis.js` for "real-time state, Socket.IO adapter, and BullMQ" | Used **only** for `cc:revoked_jti:<jti>` access-token revocation (`backend/src/services/auth.service.js`) and `/api/health/ready` (`backend/src/routes/health.routes.js`). |
| **Socket.IO Adapter** | Commented in `backend/src/config/redis.js` | Uses default in-memory Socket.IO adapter (`backend/src/socket/index.js`). `@socket.io/redis-adapter` is not installed. |
| **Host / Admin / Practice UI** | Backend APIs mounted at `/api/host`, `/api/admin`, `/api/problems`, `/api/contests/*` | Frontend `frontend/src/App.jsx` currently routes auth, dashboard, leaderboard/friends, rooms, match arena, results, history, and profile; dedicated Host/Admin/Practice pages are not wired into `App.jsx` (though `CodingWorkspace.jsx` exists as a reusable component). |

---

## 2. Repository Structure & Components

### Backend (`CodeClash/backend/src/`)

- **Entry & App Setup**:
  - `server.js`: Connects MongoDB (`connectDatabase`), initializes Redis (`getRedisClient`), runs non-destructive data migrations (`runDataMigrations`), seeds and repairs curated problems (`seedCuratedProblems`, `auditAndRepairProblems`), initializes HTTP + Socket.IO (`initSocket`), and registers `SIGTERM`/`SIGINT` graceful shutdown and process error handlers.
  - `app.js`: Configures `x-powered-by` removal, `trust proxy` (in production), mutating-request `Origin` enforcement, `helmet`, `cors`, `express.json`/`urlencoded` (1 MB limit), `cookieParser`, `sanitizeRequest`, `pino-http` logging (ignoring `/api/health*`), global `/api` rate limiter, route mounting, 404 JSON fallback, and `errorHandler`.
- **Configuration** (`config/`):
  - `index.js`: Loads `.env` (root then `backend/.env`), parses env vars, and throws at startup in `NODE_ENV=production` if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` is default or `< 32` chars.
  - `database.js`: Mongoose connection (`strictQuery: true`) and lifecycle logging.
  - `redis.js`: Singleton `ioredis` client (`maxRetriesPerRequest: null`, `enableReadyCheck: true`, exponential backoff capped at 2000 ms).
- **Middleware** (`middleware/`):
  - `auth.js`: `extractAccessToken`, `authenticateAccessToken`, `requireAuth`, `optionalAuth`, `requireRole`, `requireHost`, `requireAdmin`.
  - `errorHandler.js`: Central `errorHandler` normalizing Mongoose `CastError` (404), duplicate key `11000` (409), `ValidationError` (400), JWT errors (401), and Zod errors (400), plus `wrapAsync` and `parseSchema`.
  - `sanitize.js`: Recursive `sanitizeValue` stripping `$`-prefixed or `.`-containing keys, `sanitizeRequest`, and `assertObjectId`.
- **Routes** (`routes/`):
  - `health.routes.js`, `auth.routes.js`, `room.routes.js`, `contest.routes.js`, `match.routes.js`, `problem.routes.js`, `host.routes.js`, `admin.routes.js`, `friends.routes.js`, `stats.routes.js`.
- **Services** (`services/`):
  - `auth.service.js`, `email.service.js`, `room.service.js`, `contest.service.js`, `hostContest.service.js`, `match.service.js`, `problem.service.js`, `judge.service.js`, `driverWrapper.service.js`, `aiQuestionGenerator.service.js`, `scoring.js`, `migration.service.js`.
- **Problem Bank & Utils** (`data/`, `utils/`):
  - `data/curatedProblems.js`: Combines `requestedBatchOne.js`, `requestedBatchTwo.js`, and `requestedBatchThree.js` (150 problems). Note: 14 legacy/unwired files remain in `backend/src/data/problems/` (`advanced.js`, `arraysStrings.js`, `dp.js`, `fundamentals.js`, `graphs.js`, `greedy.js`, `hashing.js`, `heaps.js`, `helper.js`, `linkedLists.js`, `recursionBacktracking.js`, `searchingSorting.js`, `stackQueue.js`, `trees.js`).
  - `data/topicsCatalog.js`: 13 canonical DSA categories, difficulty definitions, and topic alias normalization (`normalizeTopic`, `normalizeTopics`, `categoryForTopic`).
  - `utils/testCaseValidator.js`: Validates sample/hidden test arrays, string types, intentional empty-string flags, and duplicate test inputs.

### Frontend (`CodeClash/frontend/src/`)

- **Networking & Real-Time**:
  - `lib/api.js`: Axios instance (`/api`, `withCredentials: true`), in-memory `accessToken` Bearer header injection, and single-flight 401 refresh-and-retry interceptor.
  - `lib/socket.js`: Singleton Socket.IO client (`/socket.io`, `autoConnect: false`, dynamic `auth` callback reading `getAccessToken()`, `reconnectionAttempts: 10`, `reconnectionDelay: 1000`).
- **State Stores** (`stores/`):
  - `authStore.js` (persists only `user` in `localStorage` under `codeclash-auth`; keeps `accessToken` strictly in memory), `roomStore.js`, `matchStore.js`, `toastStore.js`, `audioStore.js`.
- **Pages & Components**:
  - Pages: `LandingPage`, `LoginPage`, `RegisterPage`, `VerifyEmailPage`, `DashboardPage`, `CreateRoomPage`, `JoinRoomPage`, `LobbyPage`, `ArenaPage`, `ResultsPage`, `HistoryPage`, `LeaderboardPage`, `ProfilePage`.
  - Shared UI: `Navbar`, `CodingWorkspace`, `PlayerAvatar`, `LeagueBadge`, `FriendRequestButton`, `AudioControls`, `ToastContainer`, `ErrorBoundary`.

---

## 3. Database Schema & Relationships

MongoDB stores 10 collections via Mongoose schemas in `backend/src/models/`:

```mermaid
erDiagram
    User ||--o{ RefreshToken : "has sessions"
    User ||--o| EmailVerification : "verifies email"
    User ||--o{ Friendship : "userA / userB"
    User ||--o{ Room : "hosts"
    User ||--o{ Contest : "hosts"
    User ||--o{ ContestParticipant : "enrolls"
    User ||--o{ Submission : "submits"
    User }o--o{ Problem : "solvedProblems"

    Room ||--o| Contest : "links draft/active contest"
    Room ||--o| Match : "links active/finished match"

    Contest ||--o{ ContestParticipant : "tracks standings"
    Contest ||--o{ Submission : "contest submissions"
    Contest }o--o{ Problem : "embedded contestProblemSchema"

    Match ||--o{ Submission : "match submissions"
    Match }o--o{ Problem : "problemIds & results"
    Problem ||--o{ Submission : "targeted problem"
```

### Model Details & Indexes

| Model (`backend/src/models/`) | Key Fields | Indexes |
|---|---|---|
| `User.js` | `username`, `email`, `passwordHash` (`select: false`), `role` (`student`/`host`/`admin`/`player`), `xp`, `level`, `rating`, `currentStreak`, `bestStreak`, `solvedProblems[]`, `emailVerified`, `tokenVersion`, `failedLoginAttempts`, `lockUntil` | `username` (unique), `email` (unique), `{ rating: -1 }`, `{ xp: -1 }`, `{ isActive: 1, rating: -1 }`, `{ isActive: 1, xp: -1 }` |
| `RefreshToken.js` | `user`, `tokenHash` (SHA-256, unique), `tokenVersion`, `expiresAt`, `revokedAt`, `userAgent`, `ip` | `user`, `tokenHash` (unique), `expiresAt` (TTL `expireAfterSeconds: 0`) |
| `EmailVerification.js` | `user` (unique), `codeHash` (HMAC-SHA256), `expiresAt`, `sentAt`, `attempts` | `user` (unique), `expiresAt` (TTL `expireAfterSeconds: 0`) |
| `Friendship.js` | `userA` (smaller ObjectId string), `userB`, `requestedBy`, `status` (`pending`/`accepted`) | `{ userA: 1, userB: 1 }` (unique), `userB`, `status` |
| `Room.js` | `code` (6-char uppercase), `host`, `mode` (`duel`/`ffa`), `maxPlayers`, `status` (`lobby`/`starting`/`in_match`/`finished`/`expired`), `participants[]`, `contestConfig`, `contest`, `match`, `expiresAt` (6h TTL) | `code` (unique), `status`, `expiresAt` (TTL `expireAfterSeconds: 0`) |
| `Contest.js` | `room` (`null` for standalone), `host`, `status` (`draft`/`published`/`ready`/`active`/`completed`/`cancelled`), `visibility` (`public`/`private`), `inviteCode`, `scoringConfig`, `problems[]`, `hostApproved`, `isDeleted` | `room`, `host`, `status`, `visibility`, `inviteCode` (unique sparse), `isDeleted`, `{ visibility: 1, status: 1, isDeleted: 1, room: 1 }`, `{ host: 1, isDeleted: 1, room: 1 }` |
| `ContestParticipant.js` | `contest`, `user`, `score`, `problemsSolved`, `penaltySeconds`, `negativeMarksTotal`, `problemResults[]` | `{ contest: 1, user: 1 }` (unique), `{ contest: 1, score: -1, penaltySeconds: 1 }`, `contest`, `user` |
| `Match.js` | `room`, `contest`, `mode`, `status` (`countdown`/`running`/`finished`/`cancelled`), `startsAt`, `endsAt`, `finishedAt`, `participants[]` (embedded `problemResults[]`, `ratingDelta`, `xpEarned`), `problemIds[]` | `room`, `status`, `{ status: 1, endsAt: 1 }`, `{ 'participants.user': 1, status: 1, finishedAt: -1 }` |
| `Problem.js` | `title`, `slug`, `difficulty`, `category`, `topics[]`, `subtopics[]`, `executionMode` (`function`/`stdio`), `functionSignature`, `starterCode`, `sampleTests[]`, `hiddenTests[]` (`select: false`), `referenceSolution` (`code` `select: false`), `reviewStatus`, `isActive` | `slug` (unique sparse), `difficulty`, `category`, `reviewStatus`, `{ topics: 1, difficulty: 1 }`, `{ category: 1, difficulty: 1 }`, `{ isActive: 1, reviewStatus: 1 }` |
| `Submission.js` | `mode` (`match`/`contest`/`practice`), `match`, `contest`, `problem`, `user`, `language`, `sourceCode`, `status`, `passedCount`, `totalCount`, `testResults[]`, `scored`, `pointsAwarded`, `submittedAt`, `judgedAt` | `mode`, `match`, `contest`, `problem`, `user`, `status`, `{ match: 1, user: 1, problem: 1 }`, `{ contest: 1, user: 1, problem: 1 }`, `{ user: 1, problem: 1, mode: 1 }` |

---

## 4. Authentication, Session Lifecycle & RBAC

Implemented in `backend/src/services/auth.service.js`, `backend/src/middleware/auth.js`, `backend/src/routes/auth.routes.js`, `frontend/src/lib/api.js`, and `frontend/src/stores/authStore.js`.

```mermaid
sequenceDiagram
    participant C as Client SPA
    participant API as Express Auth Routes
    participant DB as MongoDB
    participant R as Redis / Memory Map
    participant SMTP as Nodemailer SMTP

    C->>API: POST /api/auth/register (username, email, password)
    API->>DB: Create User (emailVerified=false, Argon2id hash)
    API->>DB: Upsert EmailVerification (HMAC-SHA256 6-digit OTP)
    API->>SMTP: Send 6-digit verification code
    API-->>C: 202 { verificationRequired: true }

    C->>API: POST /api/auth/verify-email (email, code)
    API->>DB: Atomic attempt increment (<5) + timingSafeEqual check + delete OTP
    API->>DB: Set emailVerified=true & create RefreshToken (SHA-256 hash)
    API-->>C: 200 { user, accessToken } + Set-Cookie: cc_access, cc_refresh (HttpOnly)

    Note over C,API: Subsequent API calls use Bearer accessToken (15m) or cc_access cookie
    C->>API: GET /api/rooms/:id (expired accessToken)
    API-->>C: 401 TOKEN_EXPIRED
    C->>API: POST /api/auth/refresh (Cookie: cc_refresh)
    API->>DB: Atomic RefreshToken.findOneAndUpdate (revokedAt=now) -> rotate new pair
    API-->>C: 200 { user, accessToken } + new cookies
    C->>API: Retry GET /api/rooms/:id with new accessToken

    C->>API: POST /api/auth/logout
    API->>DB: Revoke RefreshToken
    API->>R: SET cc:revoked_jti:<jti> EX <remaining_ttl>
    API-->>C: 200 Clear cc_access & cc_refresh cookies
```

### Key Auth & RBAC Properties

1. **Access Token Validation (`authenticateAccessToken` in `backend/src/middleware/auth.js`)**:
   - Enforces `HS256` verification, 24-hex `sub`, non-negative integer `tv` (`tokenVersion`), and non-empty `jti`.
   - Checks `isAccessTokenRevoked(jti)` (in-memory `Map` + Redis `cc:revoked_jti:<jti>`).
   - Fetches `User` from MongoDB on every authenticated REST request / Socket handshake / Socket packet to verify `isActive` and `(user.tokenVersion || 0) === payload.tv`.
2. **Brute-Force Lockout (`loginUser`)**:
   - Increments `failedLoginAttempts`; after `AUTH_MAX_LOGIN_ATTEMPTS` (default `5`), locks account for `AUTH_LOCKOUT_MINUTES` (default `15`) returning `423 ACCOUNT_LOCKED`.
3. **Global Session Revocation**:
   - `changePassword` (`POST /api/auth/change-password`) and admin role/active updates (`PATCH /api/admin/users/:userId/role`) increment `User.tokenVersion` and mark all user `RefreshToken` rows revoked, immediately invalidating all access and refresh tokens across all devices.
4. **Role-Based Access Control**:
   - `requireAuth` for authenticated endpoints; `requireHost` (`host` or `admin`) on `/api/host/*`; `requireAdmin` (`admin`) on `/api/admin/*`. Legacy `'player'` roles are normalized to `'student'` via `normalizeRole`.
5. **Frontend Session Persistence**:
   - `authStore.js` persists only `user` (not `accessToken`) in `localStorage`. On app startup (`bootstrap()`), it calls `/api/auth/refresh` using the HTTP-only `cc_refresh` cookie to rehydrate the in-memory `accessToken`. A `loginWithTestProfile()` helper exists client-side for UI preview without backend credentials.

---

## 5. Core Workflows

### Room & Multiplayer Match Lifecycle

```mermaid
stateDiagram-v2
    [*] --> lobby : POST /api/rooms
    lobby --> lobby : join / ready / config / generate / approve
    lobby --> starting : POST /api/contests/room/:roomId/start (atomic claim)
    starting --> in_match : transitionToRunning (after 5s countdown)
    in_match --> finished : finishMatch (timer or all players complete)
    lobby --> expired : all participants leave or 6h TTL
    finished --> [*]
```

```mermaid
sequenceDiagram
    actor Host
    actor Guest
    participant API as REST API + Services
    participant WS as Socket.IO Room (`room:<id>`)
    participant Judge as judge.service.js

    Host->>API: POST /api/rooms (mode, difficulty, topics, problemCount, duration)
    Host->>API: POST /api/contests/room/:roomId/generate (useAi)
    API-->>WS: lobby:update & contest:status (draft)
    Host->>API: POST /api/contests/:contestId/approve
    API-->>WS: contest:status (ready, hostApproved=true)
    Guest->>API: POST /api/rooms/:roomId/ready { ready: true }
    API-->>WS: lobby:update

    Host->>API: POST /api/contests/room/:roomId/start
    API->>API: Atomic Room(lobby->starting) & Contest(ready->active) + Match(countdown)
    API-->>WS: lobby:update & match:state (countdown, 5s)
    Note over API: setTimeout -> transitionToRunning()
    API-->>WS: match:state (running)

    Guest->>API: POST /api/matches/:matchId/submit
    API->>Judge: Wrap code + run sample & hidden tests sequentially
    Judge-->>API: Verdict + per-test diagnostics
    API->>API: Atomic Match.findOneAndUpdate (attempts, score, penalty)
    API-->>WS: match:state + submission:result (without sourceCode)

    Note over API: Timer expires OR last player calls POST /api/matches/:matchId/complete
    API->>API: Atomic finishMatch (ranks, Elo deltas, XP, streaks)
    API-->>WS: match:finished
```

### Scoring & Progression (`backend/src/services/scoring.js`)

- **Problem Points**: `beginner: 50`, `easy: 100`, `medium: 200`, `hard: 300`, `advanced: 450`.
- **Match Penalty**: `secondsFromStart + (attempts - 1) * 20` seconds, awarded only on first `accepted` submission per problem.
- **Standings Sort**: Higher `score`, then lower `penaltySeconds`, then alphabetical `displayName`.
- **Elo Rating (`computeRatingDeltas`)**: Multiplayer average-opponent Elo with `kFactor: 32`; performance scaled linearly from `1` (rank 1) to `0` (last rank).
- **XP & Level**: `10` base XP for match completion + per-problem difficulty XP (`10`/`20`/`40`/`70`/`100`) + `25` win bonus; `levelFromXp` uses a quadratic curve (`floor((-1 + sqrt(1 + 8*xp/100)) / 2) + 1`).

### Standalone Host Contests & Practice Mode

- **Host Contests** (`backend/src/routes/host.routes.js`, `contest.routes.js`, `services/hostContest.service.js`): Hosts create/edit/publish/unpublish/soft-delete public or private contests, author custom problems, export CSV standings, and view submission analytics. Students join via `/api/contests/join`, run samples, and submit solutions scored into `ContestParticipant` (supporting points + negative marking + ICPC penalty seconds).
- **Practice Mode** (`backend/src/routes/problem.routes.js`, `services/problem.service.js`): Students browse approved problems (`/api/problems`), run samples/custom stdin (`/:problemId/run`), and submit full solutions (`/:problemId/submit`) with atomic first-solve XP & `solvedProblems` updates.

---

## 6. Real-Time Communication (Socket.IO)

Implemented in `backend/src/socket/index.js` and `frontend/src/lib/socket.js` / `roomStore.js` / `matchStore.js`:

- **Authentication**:
  - Handshake (`io.use`) validates `socket.handshake.auth.token` (or `Authorization: Bearer`) via `authenticateAccessToken`.
  - Packet middleware (`socket.use`) re-validates `socket.data.accessToken` on every incoming socket event and disconnects on invalid/revoked/expired tokens.
  - `auth:refresh` event allows a connected socket to rotate its stored `socket.data.accessToken` after an HTTP token refresh.
  - Client `getSocket()` supplies `auth: (cb) => cb({ token: getAccessToken() })`, ensuring every reconnect reads the latest in-memory access token.
- **Rooms & Events**:
  - Client -> Server: `room:join` (verifies participant membership, joins `room:${roomId}`, sets `connected: true`, broadcasts `lobby:update`), `room:leave`, `lobby:ready`, `match:sync`, `auth:refresh`.
  - Server -> Client: `lobby:update`, `lobby:closed`, `contest:status`, `match:state`, `match:finished`, `submission:result`.
- **Disconnect & Reconnect**:
  - On `disconnect`, the server checks `io.in('room:' + roomId).fetchSockets()` before marking `connected: false`, preventing multi-tab/quick-reconnect false offline states.
  - Client stores (`roomStore.js`, `matchStore.js`) bind `s.on('connect', ...)` so any transport drop + auto-reconnect re-emits `room:join` and `match:sync` to reconcile missed state.

---

## 7. Code Execution & Judging Pipeline

Implemented in `backend/src/services/driverWrapper.service.js` and `backend/src/services/judge.service.js`:

```mermaid
flowchart LR
    Sub["Submission / Sample Run\n(language, sourceCode)"] --> Mode{"problem.executionMode"}
    Mode -->|"function"| Wrap["driverWrapper.service.js\nInject ListNode/TreeNode + JSON I/O driver"]
    Mode -->|"stdio"| Pass["Pass sourceCode unchanged"]
    Wrap --> Dispatch{"Configured Engine"}
    Pass --> Dispatch
    Dispatch -->|"ONLINE_COMPILER_API_KEY"| OC["OnlineCompiler.io\nPOST /api/run-code-sync/ (15s timeout)"]
    Dispatch -->|"JUDGE0_API_KEY"| J0["Judge0 CE\nPOST + 400ms poll x30 (10s timeout)"]
    Dispatch -->|"Neither set"| Mock["mockJudge\nPasses iff /CODECLASH_SOLVE/ matches"]
    OC --> Cmp["compareOutputs()\nexact | boolean | unordered_array |\nunordered_2d_array | float_1e5"]
    J0 --> Cmp
    Mock --> Cmp
```

- **Isolation**: User code is never executed inside the Node.js process; when an external key is configured, compilation and sandboxing are delegated to OnlineCompiler.io or Judge0 CE.
- **Hidden Test Protection**: `Problem.hiddenTests` has `select: false` and is stripped from all public DTOs (`toPublic()`). `Submission.toPublic()` sets `isHidden: true` and omits `expectedOutput` and `stdout` for hidden test cases; `submission:result` broadcasts omit `sourceCode`.
- **Sequential Execution**: Test cases execute sequentially (`for ... await runTestCase(...)`) and short-circuit immediately on `compilation_error`.

---

## 8. Security Controls

- **Transport & Headers** (`app.js`): `helmet` (CSP enabled in production, `crossOriginResourcePolicy: 'same-origin'`, `referrerPolicy: 'strict-origin-when-cross-origin'`), `x-powered-by` disabled, `trust proxy` set to `1` in production.
- **CSRF / Origin Protection** (`app.js`): Mutating methods (`POST`, `PUT`, `PATCH`, `DELETE`) with a browser `Origin` header not in `CORS_ORIGINS` fail immediately with `403 ORIGIN_NOT_ALLOWED`. Refresh cookies use `HttpOnly` + `SameSite=lax` (configurable).
- **Injection & Validation**:
  - `sanitizeRequest` recursively strips keys starting with `$` or containing `.` from `req.body`, `req.query`, and `req.params`.
  - `assertObjectId` validates MongoDB ObjectIds on route params/body IDs.
  - Zod v4 schemas validate request bodies via `parseSchema` (with `.issues` handling in both `parseSchema` and `errorHandler.js`).
  - Regex searches in `problem.service.js` and `admin.routes.js` escape special regex characters and require string query types.
- **Rate Limiting**:
  - Global `/api` limiter (`200` req / `15m` default; `MemoryStore`).
  - Stricter auth limiters in `auth.routes.js` (`/login`: 20/15m, `/register`: 15/15m, `/verify-email`: 20/15m, `/resend-verification`: 5/15m, `/refresh`: 60/15m).
  - Code execution limiters (`contest.routes.js`: 30/1m, `problem.routes.js`: 30/1m, `match.routes.js`: 40/1m).
- **Secrets & Error Handling**: Production startup refuses default/short JWT secrets (`config/index.js`). Production `errorHandler` hides stack traces and non-operational error details.

---

## 9. Performance, Concurrency & Deployment

### Concurrency & Performance Characteristics

- **Atomic State Transitions**:
  - `startMatch` atomically claims `Room` (`lobby -> starting`) and `Contest` (`ready -> active`) via `findOneAndUpdate`.
  - `submitCode` atomically increments attempts and awards first-accept points/penalty via `Match.findOneAndUpdate` with `arrayFilters` + `$elemMatch` guards, preventing Mongoose `VersionError` across concurrent players and double-scoring within a player.
  - `finishMatch` atomically claims `Match` (`countdown|running -> finished`) and batch-loads `Problem` difficulties in a single query.
  - `submitPracticeProblem` atomically claims first-solve XP via `User.findOneAndUpdate({ solvedProblems: { $ne: problem._id } }, { $addToSet, $inc })`.
- **Known Bottlenecks**:
  - **Synchronous Judging**: `judgeSubmission` runs sequentially inside HTTP POST handlers (not offloaded to BullMQ workers).
  - **Startup Problem Sync**: `seedCuratedProblems()` and `auditAndRepairProblems()` perform sequential Mongoose queries across 150 problems on server startup.
  - **In-Memory Timers & Rate Limiters**: `scheduled` match `setTimeout` handles (`match.service.js`) and `express-rate-limit` stores are single-process in-memory; a server restart during an active match loses pending timers.

### Deployment Topology

`docker-compose.yml` provides local stateful backing services:
- `mongodb` (`mongo:7`, port `27017`, persistent volume `mongodb_data`, `mongosh` healthcheck).
- `redis` (`redis:7-alpine`, port `6379`, AOF enabled, persistent volume `redis_data`, `redis-cli ping` healthcheck).
- Backend (`npm run start` -> `node src/server.js`) and Frontend (`vite build` static bundle or `vite` dev server with `/api` and `/socket.io` proxy) run as Node processes (container definitions in `docker-compose.yml` are commented out for future use).
- Readiness (`/api/health/ready`) pings MongoDB and Redis (bounded by a 500 ms Redis timeout) and returns `200` or `503`.

---

## 10. Architectural Decisions & Trade-offs

1. **Modular Monolith over Microservices**: Keeps HTTP APIs, Socket.IO broadcasts, and match state transitions in one Node.js process with shared Mongoose models and low operational overhead.
2. **External Code Execution APIs over Local Containers**: Delegating untrusted code execution to OnlineCompiler.io / Judge0 CE avoids maintaining Docker-in-Docker sandboxes, cgroups, and seccomp profiles on the API host, trading per-testcase network latency for host security.
3. **MongoDB as Primary State + Redis for Ephemeral Token Revocation**: Storing rooms, matches, and contest standings in MongoDB simplifies durability and auditing, while Redis accelerates JTI revocation checks with automatic fallback to an in-memory `Map` in dev/test.
4. **Short-Lived In-Memory Access Tokens + HttpOnly Rotating Refresh Cookies**: Reduces XSS token-theft impact while supporting seamless Axios + Socket.IO token renewal.

---

## 11. Verified Implementations vs. Untested Assumptions

| Area | Verification Status | Evidence / Notes |
|---|---|---|
| **Zod v4 validation & `parseSchema`** | **Verified** | Confirmed `zod@4.6.7` omits `error.errors` (`undefined`) and exposes `error.issues`; updated all 13 route call sites and `errorHandler.js`. |
| **Scoring, Judge mocking, Auth service, Problem bank, Security headers** | **Verified (Unit / Mocked)** | Verified by Vitest suites (`scoring.test.js`, `judge.service.test.js`, `auth.service.test.js`, `email.service.test.js`, `contest.service.test.js`, `problem.service.test.js`, `auth.test.js`, `Submission.test.js`, `testCaseValidator.test.js`, `app.security.test.js`, `stats.routes.test.js`, `health.routes.test.js`) and frontend tests (`progression.test.js`, `authStore.test.js`). |
| **Linting & Frontend Production Build** | **Verified** | `eslint` passed with 0 errors on backend and frontend; `vite build` succeeded. |
| **MongoDB Integration Flows** | **Untested (Requires Live MongoDB)** | `auth.routes.test.js` (7 tests) and `match.flow.test.js` (1 test) are gated behind `RUN_INTEGRATION`; `friends.routes.test.js` skips when `localhost:27017` is unavailable. Note: `match.flow.test.js` line 105 expects `200` for a non-host `GET /api/contests/:id`, whereas `contest.service.js` currently enforces `403 NOT_HOST`. |
| **Live Redis, Socket.IO Reconnect, SMTP, Gemini, OnlineCompiler/Judge0** | **Untested at Runtime** | No live Redis, MongoDB, SMTP server, Gemini key, or Judge API was running in this audit environment. Socket.IO reconnect/auth-refresh and external API timeouts were verified by static code inspection only. |
| **Concurrency Fixes (`match.service.js`, `hostContest.service.js`, `problem.service.js`)** | **Verified by Inspection (No Load Test)** | Atomic `findOneAndUpdate` filters (`$elemMatch` + `arrayFilters`) and score recomputation logic were verified against Mongoose/MongoDB semantics; concurrent load behavior has not been stress-tested against a live MongoDB replica/instance. |
