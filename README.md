# IntelliMeet

AI-powered enterprise meeting and collaboration platform built with React, TypeScript, Node.js, Express, Socket.IO, WebRTC, and MongoDB.

## Features

- JWT authentication with seeded demo accounts and role-aware APIs
- Strong-password registration, profile/password management, session expiry, and account lockout protection
- Meeting scheduling, search, secure join codes, participant presence, status controls, cancellation, and history
- Browser camera/microphone, screen sharing, recording, and peer-to-peer WebRTC signaling
- Live meeting chat, shared notes, transcription feed, reactions, and typing indicators
- Meeting intelligence: summaries and structured action items (deterministic demo mode; optional AI provider)
- Team task board with action-item creation, completion controls, priorities, due dates, and deletion
- Analytics dashboard with productivity, engagement, and completion metrics
- Notifications, unread indicators, global meeting search, and copyable invite links/codes
- Secure HTTP headers, rate limiting, input validation/sanitization, password hashing, request IDs, audit logging, and health checks
- Responsive UI, Docker images, GitHub Actions CI, and production static serving

## Quick start

Requires Node.js 20+.

```bash
copy .env.example .env
npm install
npm run install:all
npm run dev
```

Open `http://localhost:5173`. Demo credentials:

- `admin@intellmeet.dev` / `Admin123!`
- `maya@intellmeet.dev` / `Demo123!`

MongoDB is optional for the portfolio demo. When `MONGODB_URI` is omitted, the API uses a seeded in-memory store. Data resets when the server restarts.

## Production

```bash
npm run build
npm start
```

The Express server serves `client/dist` in production. Set a strong `JWT_SECRET`, an HTTPS frontend URL, and `MONGODB_URI`.

## Verification

With the API running, you can run the smoke test:

```bash
npm run smoke
```

Set `SMOKE_BASE_URL` if the API is not running on `http://127.0.0.1:4000`.

## Architecture

```text
React + TanStack Query + Zustand
          | REST / Socket.IO
Express API + WebRTC signaling
          |
MongoDB (production) / seeded memory adapter (demo)
          |
Optional OpenAI-compatible meeting intelligence
```

## API highlights

- `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `PATCH /api/auth/profile`
- `GET /api/users`
- `GET/POST /api/meetings`, `GET/PATCH/DELETE /api/meetings/:id`, `POST /api/meetings/:id/join`
- `POST /api/meetings/:id/summarize`
- `GET/POST/PATCH/DELETE /api/tasks`
- `GET/PATCH /api/notifications`
- `GET /api/admin/audit`
- `GET /api/analytics`
- `GET /health`

## Security notes

Helmet sets browser security headers; API and authentication endpoints are rate limited; repeated failed logins are locked out; passwords use bcrypt; JWTs include issuer/audience, expiry, and random IDs; request bodies are size-limited, validated, and sanitized; sensitive production startup requires a custom `JWT_SECRET`; and admin actions are available through an audit-log endpoint. WebRTC media is encrypted in transit by the browser. Production group calls at the 50+ participant target require an SFU such as LiveKit, mediasoup, or Jitsi rather than peer mesh.

## Honest scope

This repository is a complete, locally runnable portfolio product. Cloud-scale claims in the supplied brief (5,000 participants, 99.95% SLA, Kubernetes autoscaling) require deployed infrastructure and load testing and are intentionally not claimed as verified here.
