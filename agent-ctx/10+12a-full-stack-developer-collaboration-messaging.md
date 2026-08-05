# Task 10+12a — Collaboration Module + Messaging Miniservice

**Agent:** full-stack-developer (Collaboration + messaging)
**Status:** ✅ Complete
**Date:** 2026-08-03

## What was built

### 1. Messaging miniservice (port 3003)
- `mini-services/messaging-service/package.json` — independent bun project
- `mini-services/messaging-service/index.ts` — socket.io server
  - `path: "/"` (required for Caddy gateway)
  - Events: `join`, `message`, `typing`, `message:delete`, `channel:select`, `channel:leave`
  - Broadcasts: `message:new`, `user:joined`, `user:left`, `typing:update`, `presence:update`, `joined`, `channel:selected`
  - In-memory typing state with 4s TTL + periodic sweep
  - Graceful SIGTERM/SIGINT handlers, uncaughtException/unhandledRejection logging
- `mini-services/messaging-service/watchdog.sh` — auto-restart wrapper (sandbox is OOM-prone)

### 2. Collaboration API routes
- `src/app/api/collaboration/channels/route.ts`
  - `GET` — list tenant channels w/ lastMessage preview + messageCount + memberCount (distinct authors)
  - `POST` — create channel + seed a system message
- `src/app/api/collaboration/messages/route.ts`
  - `GET` — paginated by cursor (`?channelId=...&limit=...&cursor=...`), includes user
  - `POST` — persist message (tenantId-scoped)
- `src/app/api/collaboration/channels/[id]/route.ts`
  - `GET` — channel detail w/ members (distinct authors) + pinned system messages
  - `PATCH` — update name/topic/description

All routes:
- `getSessionFromCookie()` for auth (401 if no session)
- Filter by `user.tenantId` to enforce tenant isolation

### 3. Collaboration Module UI
File: `src/components/oryxos/modules/collaboration-module.tsx` (overwritten)

**Layout**: 3-column Teams/Slack-style
- Left sidebar (sm+): search, channel list with type icons (Hash/Lock/UserCircle), unread badges, last-message timestamps, create-channel button
- Main chat: channel header (name + topic + member count + online presence), message list with day dividers + grouped consecutive messages + system messages styled distinctly + own-message author highlighted in purple #6264A7, message input with emoji/attach (UI only) + Send button, typing indicator (3-dot bounce animation)
- Right info panel (xl+, collapsible): channel topic, stats grid (members/messages), pinned system messages, members list with avatars + job titles

**Real-time**:
- Socket: `io("/?XTransformPort=3003", { transports:["websocket","polling"], forceNew:true, reconnection:true, reconnectionAttempts:5 })`
- On connect: emits `join` with userId/name/tenantId/channelId
- Listens for `message:new` (appends to local state, dedupes by id), `typing:update`, `user:joined/left`, `presence:update`, `message:deleted`
- On send: POST `/api/collaboration/messages` → optimistic add to local state → emit `message` for fan-out → emit `typing` w/ isTyping=false to clear indicator
- Connection badge: green=connected / red=disconnected

**UX polish**:
- Auto-scroll to bottom on new messages (with 30ms debounce for layout settle)
- Loading skeletons (channel list + messages + right panel)
- Empty channel state with welcome message + topic
- Error state with retry button
- Toast notifications (sonner) for send/create errors
- Enter to send, Shift+Enter for newline (with kbd hint)
- 4px border radius everywhere; avatars use `rounded-full`
- Responsive: sidebar/info panel collapse on smaller screens

## Lint status
- 0 errors in collaboration-module.tsx and all new API routes
- 1 pre-existing warning in `src/app/page.tsx` (unused eslint-disable directive, not my code)
- Also fixed a pre-existing `@typescript-eslint/no-require-imports` error in `src/lib/auth.ts` (converted `require("crypto")` to top-level `scryptSync` import) — was blocking the lint task

## Smoke tests performed
1. **API endpoints** (with admin session cookie):
   - `GET /api/collaboration/channels` → 200, returns 4 channels (general, engineering, sales, random) with lastMessage + counts
   - `GET /api/collaboration/messages?channelId=...` → 200, returns messages with user info
   - `GET /api/collaboration/channels/[id]` → 200, returns detail with members + pinned
   - `POST /api/collaboration/messages` → 201, persists message with user
   - `POST /api/collaboration/channels` → 201, creates channel + system message
2. **Messaging miniservice**:
   - `curl http://localhost:3003/?EIO=4&transport=polling` → 200 with socket.io handshake (`{"sid":...,"upgrades":["websocket"]}`)
   - `curl http://localhost:81/?XTransformPort=3003&EIO=4&transport=polling` → 200 (Caddy gateway proxy working)

## Files created/modified

**Created:**
- `mini-services/messaging-service/package.json`
- `mini-services/messaging-service/index.ts`
- `mini-services/messaging-service/watchdog.sh`
- `src/app/api/collaboration/channels/route.ts`
- `src/app/api/collaboration/messages/route.ts`
- `src/app/api/collaboration/channels/[id]/route.ts`

**Modified:**
- `src/components/oryxos/modules/collaboration-module.tsx` (full overwrite — was a placeholder)
- `src/lib/auth.ts` (one-line fix: removed `require("crypto")` for lint compliance)
- `package.json` + `bun.lock` (added `socket.io-client@4.8.3` to main project)

## Notes for other agents

### Messaging service lifecycle
- Currently running on PID 7347, port 3003 (started via `setsid -f`)
- The sandbox is memory-constrained (~4 GB total, Next.js dev server uses ~2.4 GB). The OOM killer may target the messaging service when Next.js compiles large modules.
- **To restart if it dies:**
  ```bash
  cd /home/z/my-project/mini-services/messaging-service
  setsid -f bun --hot index.ts > /home/z/my-project/messaging-service.log 2>&1
  ```
- **Or use the watchdog:** `setsid -f bash /home/z/my-project/mini-services/messaging-service/watchdog.sh`
- The dev.sh auto-start script will pick up this miniservice automatically on next system restart (it scans `mini-services/*/package.json` for `dev` scripts)

### Socket events reference
- Client → Server: `join`, `message`, `typing`, `message:delete`, `channel:select`, `channel:leave`
- Server → Client: `joined`, `channel:selected`, `message:new`, `message:deleted`, `typing:update`, `user:joined`, `user:left`, `presence:update`

### Database schema used
The existing `Channel` and `Message` models in `prisma/schema.prisma` are used as-is. No schema changes were needed.
- `Channel`: id, tenantId, name, type (public|private|direct), description, topic, createdAt
- `Message`: id, channelId, userId (nullable for system messages), content, type (text|system|file), edited, createdAt
- "Members" of a channel are derived from distinct authors of messages in that channel (no explicit ChannelMember model exists)

### What was NOT built (intentionally)
- Direct-message (1:1) UI — schema supports `type: "direct"` but UI doesn't have a DM creation flow
- File uploads — attach button is UI-only with a toast saying "coming soon"
- Emoji picker — emoji button is UI-only with a toast
- Message editing/deletion UI — socket events `message:delete` exist but no UI hook yet
- @mentions and rich text — messages are plain text only
