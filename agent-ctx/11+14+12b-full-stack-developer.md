# Task 11+14+12b — full-stack-developer (cpanel + AI + notification)

## Scope
Built three deliverables for OryxOS:
1. **Control Panel (cpanel_app)** — platform administration
2. **AI Assistant Module** — LLM-powered chat copilot (z-ai-web-dev-sdk)
3. **Notification Miniservice** (port 3001) — REST notification dispatch

## Files Created / Modified

### CPanel app
- `src/components/oryxos/cpanel/cpanel-app.tsx` — Full self-contained admin shell with top bar, sidebar, 9 sections (Overview, Tenants, Users, Modules, Billing, Security, Audit Logs, System Health, Settings) and sticky footer. Office-gray `#605E5C` accent. Data-dense tables, KPIs, charts (recharts).

### CPanel API routes
- `src/app/api/cpanel/overview/route.ts` — GET aggregated platform stats (tenant/user/session counts, MRR/ARR, plan distribution, module usage, growth trend, recent signups)
- `src/app/api/cpanel/tenants/route.ts` — GET (search/filter) + PATCH (suspend/activate with audit log)
- `src/app/api/cpanel/users/route.ts` — GET cross-tenant user list with filters
- `src/app/api/cpanel/audit-logs/route.ts` — GET searchable audit log entries
- `src/app/api/cpanel/health/route.ts` — GET 9 microservices health (live-pings notification service on :3001)
- All routes enforce `user.role === 'owner' || 'admin'` (returns 403 otherwise)

### AI Assistant module
- `src/components/oryxos/modules/ai-assistant-module.tsx` — Chat UI with collapsible sidebar (history + suggested prompts), welcome panel with capabilities, message bubbles (user right / AI left), markdown rendering (react-markdown), typing indicator, error/fallback badges, quick-prompt chips, conversation persistence to localStorage.
- Office-blue `#0078D4` accent.

### AI API route
- `src/app/api/ai/chat/route.ts` — POST handler using z-ai-web-dev-sdk (dynamic import to avoid client bundling). System prompt contextualizes OryxOS + current user. Try/catch returns friendly fallback message on SDK failure. Sanitizes & truncates messages, keeps last 20 turns.

### Notification miniservice (port 3001)
- `mini-services/notification-service/package.json` — bun --hot entry
- `mini-services/notification-service/index.ts` — Bun.serve REST service with:
  - `GET /health` — status + uptime
  - `POST /notify` — accepts `{ userId, type, title, body, link }`, stores in-memory, returns `{ ok, id }`
  - `GET /stats` — counters by type
  - `GET /recent` — recent notifications (debug)
  - CORS headers on all responses, graceful SIGTERM/SIGINT shutdown, structured logging.

## Verification
- All CPanel endpoints tested with admin session (200 OK) — overview, tenants, users, audit-logs, health all return real Prisma data.
- Tenant PATCH suspend/activate creates audit log entries correctly.
- Non-admin user gets 403 Forbidden.
- AI chat returns structured markdown response from GLM-4 in ~2.8s.
- Notification service responds on port 3001 with /health, /notify, /stats, /recent all returning 200.
- Lint passes clean on all my new files (errors in erp-module.tsx are from a previous agent, not in scope).
- Dev server compiles and serves all new routes.

## Key Decisions
- CPanel has its own layout (separate from dashboard shell) with darker Office-gray `#605E5C` accent — distinctly "admin" feel vs. the regular dashboard.
- AI route uses dynamic `import("z-ai-web-dev-sdk")` to keep the SDK out of the client bundle.
- AI conversations persist to localStorage so users don't lose history on refresh.
- Notification service uses in-memory store (capped at 5000) — production would push to FCM/APNS/email/webhook.
- Health endpoint live-pings the notification service to show real status (degraded if unreachable).
- All UI uses `rounded-[4px]` per design rules.
