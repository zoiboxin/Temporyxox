/**
 * OryxOS API Gateway — Proxy utility for routing requests to microservices
 * 
 * Each module microservice has its own database and runs on a separate port.
 * This utility forwards requests from Next.js API routes to the appropriate microservice.
 * 
 * Architecture:
 *   Frontend → Next.js API Route (gateway) → Microservice (own database)
 * 
 * Microservice ports:
 *   HR:          3010
 *   CRM:         3011
 *   ERP:         3012
 *   Projects:    3013
 *   Finance:     3014
 *   Assets:      3015
 *   Procurement: 3016
 *   Inventory:   3017
 *   Vendor:      3018
 *   Expense:     3019
 *   Pathology:   3020
 *   Sales:       3022
 *   Notification: 3001
 *   Messaging:   3003
 */

export const SERVICE_PORTS = {
  hr: 3010,
  crm: 3011,
  erp: 3012,
  projects: 3013,
  finance: 3014,
  assets: 3015,
  procurement: 3016,
  inventory: 3017,
  vendor: 3018,
  expense: 3019,
  pathology: 3020,
  sales: 3022,
  notification: 3001,
  messaging: 3003,
} as const;

export type ServiceName = keyof typeof SERVICE_PORTS;

/**
 * Forward a request to a microservice.
 * Usage in Next.js API routes:
 * 
 * export async function GET(req: Request) {
 *   return proxyRequest("hr", "/api/employees", req);
 * }
 */
export async function proxyRequest(
  service: ServiceName,
  path: string,
  req: Request,
  options?: { method?: string; tenantId?: string }
): Promise<Response> {
  const port = SERVICE_PORTS[service];
  const method = options?.method || req.method;
  
  // Get tenant ID from cookie or use default
  const tenantId = options?.tenantId || "default-tenant";
  
  // Build the target URL
  const url = new URL(path, `http://localhost:${port}`);
  
  // Copy query params from the original request
  const reqUrl = new URL(req.url);
  reqUrl.searchParams.forEach((value, key) => {
    if (key !== "XTransformPort") {
      url.searchParams.append(key, value);
    }
  });
  
  // Get request body for POST/PATCH/PUT/DELETE
  // (task/comment/discussion/wiki/announcement deletes send { id } in the body)
  let body: string | undefined;
  if (["POST", "PATCH", "PUT", "DELETE"].includes(method)) {
    try {
      body = await req.text();
    } catch {
      body = undefined;
    }
  }
  
  try {
    const response = await fetch(url.toString(), {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-tenant-id": tenantId,
      },
      body,
    });
    
    const text = await response.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    
    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error(`[api-gateway] Error proxying to ${service}:${port}${path}:`, err);
    return new Response(
      JSON.stringify({ error: `Microservice ${service} unavailable: ${err.message}` }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }
}

/**
 * Get the microservice port for a given module.
 */
export function getServicePort(service: ServiceName): number {
  return SERVICE_PORTS[service];
}

/**
 * Health check all microservices.
 */
export async function checkAllServices(): Promise<Record<string, { status: string; port: number; healthy: boolean }>> {
  const results: Record<string, any> = {};
  
  for (const [name, port] of Object.entries(SERVICE_PORTS)) {
    try {
      const res = await fetch(`http://localhost:${port}/health`, {
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const data = await res.json();
        results[name] = { status: data.status || "ok", port, healthy: true, uptime: data.uptime };
      } else {
        results[name] = { status: "error", port, healthy: false };
      }
    } catch {
      results[name] = { status: "offline", port, healthy: false };
    }
  }
  
  return results;
}
