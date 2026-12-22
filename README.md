# CodeClash

**Compete. Code. Conquer.**

AI-powered multiplayer coding game for DSA practice.

## Stack

- **Frontend**: React (JS), Vite, Tailwind CSS, Monaco Editor, Zustand, Socket.IO Client
- **Backend**: Node.js (JS ESM), Express, Socket.IO, Mongoose, BullMQ, Zod, JWT, Argon2
- **Data**: MongoDB (persistent), Redis (real-time state)
- **Judging**: Judge0 (mock fallback when key unset)
- **AI**: Gemini API (curated fallback)

## Project layout

- `frontend/` contains the React application.
- `backend/` contains the Express API, real-time services, and tests.
- `docs/` contains product and system design documentation.

## MVP status

| Module | Status |
|--------|--------|
| Auth (register/email verification/login/refresh/logout/me) | Done |
| Private rooms + invite codes + lobby | Done |
| Socket.IO presence & lobby sync | Done |
| Contest generation (AI + curated) | Done |
| Host review & approve | Done |
| Match engine + server timer | Done |
| Monaco arena + multi-language submit | Done |
| Judge0 integration (+ dev mock) | Done |
| Scoring, XP, rating, streaks | Done |
| Results + match history + profile | Done |

## Quick start

```bash
docker compose up -d
cp .env.example .env
cd backend && npm install && npm run dev
cd frontend && npm install && npm run dev
```

Run the backend and frontend commands in separate terminals.

- App: http://localhost:5173
- API: http://localhost:5000
- Health: http://localhost:5000/api/health

### Email verification configuration

- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — SMTP settings required to deliver signup verification codes
- `EMAIL_OTP_SECRET` — optional secret used to hash verification codes (defaults to `JWT_REFRESH_SECRET`)
- `EMAIL_OTP_TTL_MINUTES` — verification code lifetime (default 10 minutes)
- `EMAIL_OTP_RESEND_COOLDOWN_SECONDS` — per-account resend cooldown (default 60 seconds)

Fill in the SMTP values in `.env` and restart the backend before registering users.

### Optional keys in `.env`

- `GEMINI_API_KEY` — AI problem generation (else curated bank)
- `ONLINE_COMPILER_API_KEY` — real code execution via OnlineCompiler.io (preferred if set)
- `JUDGE0_API_KEY` — alternative real execution via Judge0 (else mock judge; use `// CODECLASH_SOLVE` in code to force pass in dev)

## Play flow

1. Register and verify the emailed code / log in
2. Create room (or join with code)
3. Host: Generate contest → Approve → players Ready → Start match
4. Code in Monaco, submit, watch live leaderboard
5. Results screen awards XP + rating

## Main API routes

- `POST /api/auth/register` — create an unverified account and send a code
- `POST /api/auth/verify-email` — verify the code and start a session
- `POST /api/auth/resend-verification` — resend a code
- `POST /api/auth/*` — login, refresh, logout, change password, me
- `POST /api/rooms` — create
- `POST /api/rooms/join` — join by code
- `GET /api/rooms/:id` — lobby
- `POST /api/rooms/:id/ready` — toggle ready
- `GET /api/friends` — friends and pending requests
- `POST /api/friends/requests` — send a friend request by username
- `POST /api/friends/requests/:requestId/accept` — accept a friend request
- `DELETE /api/friends/requests/:requestId` — decline or cancel a request
- `DELETE /api/friends/:friendId` — remove a friend
- `GET /api/friends/leaderboard` — friends leaderboard
- `POST /api/contests/room/:roomId/generate`
- `POST /api/contests/:id/approve`
- `POST /api/contests/room/:roomId/start`
- `GET /api/matches/:id` — match state
- `GET /api/matches/:id/problems`
- `POST /api/matches/:id/submit`
- `GET /api/matches/history`

## License

UNLICENSED – private project.
