# Polyglot Microservice Architecture — OryxOS

OryxOS is a multi-tenant SaaS platform composed of small, autonomous
**module microservices**. Each module (HR, CRM, ERP, Projects, Finance,
Notification, Messaging, Assets, …) is a standalone process with its own
SQLite database, completely isolated from the main Next.js app.

The defining design choice is that microservices communicate with the
main app exclusively over **HTTP + JSON**. The Next.js frontend never
imports any microservice code, never shares a runtime, and never knows
what language the service is written in. As long as a service fulfils
four small contract requirements, the platform treats it as a first-class
module.

## The 4-Requirements Contract

A microservice can be written in **any language** (Bun/TypeScript,
Python/Flask, Go, Rust, Java, Ruby, PHP, …) provided it:

1. **Listens on a known TCP port.**
   Each module is registered in
   [`src/lib/api-gateway.ts`](./api-gateway.ts) under `SERVICE_PORTS`.
   ```ts
   export const SERVICE_PORTS = {
     hr: 3010, crm: 3011, erp: 3012, projects: 3013,
     finance: 3014, notification: 3001, messaging: 3003,
     assets: 3015,
   } as const;
   ```

2. **Reads the `x-tenant-id` header on every request** and filters all
   data by that tenant. This is the multi-tenant isolation boundary —
   there is no shared global state. Different tenants see different rows
   even when they hit the same endpoint.

3. **Responds with `Content-Type: application/json`** for all endpoints.
   The gateway parses the body as JSON and forwards it verbatim to the
   browser. Non-JSON responses are passed through as text but cannot be
   consumed by the standard React hooks.

4. **Exposes `GET /health` returning:**
   ```json
   { "status": "ok", "service": "assets", "port": 3015 }
   ```
   The dashboard's health panel polls every `/health` endpoint to show
   green/red badges in the control panel.

## The Gateway Pattern (`proxyRequest`)

The Next.js app does **not** talk to microservices directly from the
browser. Instead, every microservice endpoint has a thin Next.js API
route that calls `proxyRequest`:

```ts
// src/app/api/assets/route.ts
import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";

export async function GET(req: NextRequest) {
  return proxyRequest("assets", "/api/assets", req);
}
export async function POST(req: NextRequest) {
  return proxyRequest("assets", "/api/assets", req);
}
```

`proxyRequest` does three things:

1. **Resolves the tenant ID** — it reads the user's session cookie via
   `getSessionFromCookie()` and falls back to `default-tenant`.
2. **Injects the `x-tenant-id` header** so the microservice can scope
   every query.
3. **Forwards the JSON body & query params**, then returns the upstream
   JSON to the browser with the correct HTTP status code.

This indirection gives us:

- **Cookie-based auth** — the browser only sends the Next.js auth cookie.
  Microservices never see credentials.
- **A single CORS origin** — the Next.js app is the only origin the
  browser talks to.
- **Polyglot freedom** — swap a Bun service for a Go service tomorrow
  without touching the frontend.

## Tenant Isolation

Every microservice stores a `tenantId TEXT NOT NULL` column on every
row. All read queries are scoped:

```sql
SELECT * FROM assets WHERE tenantId = ?;
```

The tenant ID arrives via the `x-tenant-id` header, which is set by
`proxyRequest` and **cannot be set by the browser** — the gateway
overwrites any client-supplied value with the value resolved from the
authenticated session. This guarantees that users can never read or
write another tenant's data, even if they craft a malicious request.

## Examples in Other Languages

### Python / Flask

```python
# mini-services/iot-service/app.py
from flask import Flask, request, jsonify
app = Flask(__name__)

@app.get("/health")
def health():
    return jsonify(status="ok", service="iot", port=3016)

@app.get("/api/devices")
def list_devices():
    tenant = request.headers.get("x-tenant-id", "default-tenant")
    return jsonify(items=[d for d in DEVICES if d["tenantId"] == tenant])
```

Run with `flask run --port 3016`. Add `iot: 3016` to `SERVICE_PORTS`,
create the Next.js proxy route `src/app/api/iot/devices/route.ts`
calling `proxyRequest("iot", "/api/devices", req)`, and you're done.

### Go (net/http)

```go
// mini-services/iot-service/main.go
func main() {
    http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
        json.NewEncoder(w).Encode(map[string]any{
            "status": "ok", "service": "iot", "port": 3016,
        })
    })
    http.HandleFunc("/api/devices", func(w http.ResponseWriter, r *http.Request) {
        tenant := r.Header.Get("x-tenant-id")
        if tenant == "" { tenant = "default-tenant" }
        // ... query database filtered by tenant ...
        json.NewEncoder(w).Encode(map[string]any{"items": items})
    })
    http.ListenAndServe(":3016", nil)
}
```

### Rust (axum)

```rust
async fn health() -> impl IntoResponse {
    Json(serde_json::json!({"status":"ok","service":"iot","port":3016}))
}

async fn list_devices(headers: HeaderMap) -> impl IntoResponse {
    let tenant = headers.get("x-tenant-id")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("default-tenant");
    // ... query DB ...
    Json(serde_json::json!({"items": items}))
}
```

In every case, the frontend code is **identical**:

```ts
const { data } = useQuery({
  queryKey: ["iot-devices"],
  queryFn: () => api.get("/api/iot/devices"),
});
```

## Service Discovery & Health Checks

```ts
import { checkAllServices } from "@/lib/api-gateway";

const statuses = await checkAllServices();
// { hr: { healthy: true, port: 3010 }, crm: { healthy: true, port: 3011 }, ... }
```

This iterates every entry in `SERVICE_PORTS`, calls `/health` with a
3-second timeout, and returns a map used by the CPanel health page.

## Summary

| Requirement         | Why                                                   |
| ------------------- | ----------------------------------------------------- |
| Known TCP port      | Lets the gateway route requests deterministically    |
| `x-tenant-id` header| Enforces tenant isolation without shared auth state  |
| JSON responses      | Lets the frontend use a single `apiFetch` helper     |
| `/health` endpoint  | Powers the CPanel health dashboard & alerting        |

That's it. Four small rules unlock a polyglot architecture where every
module team can pick the right tool for the job while the platform
maintains a uniform, secure, tenant-isolated experience.
