import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";

/* ═══════════════════════════════════════════════════════════════
   Domain Rules API — cpanel admin

   GET    /api/cpanel/domain-rules
          → { success, data: { reserved, blocked, registeredDomains, stats } }
   POST   /api/cpanel/domain-rules  { word, list: "reserved"|"blocked" }
   DELETE /api/cpanel/domain-rules?word=X&list=reserved
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "domain_rules";
const CACHE_KEY = "cpanel:domain-rules";
const CACHE_TTL = 10_000;

const DEFAULT_RESERVED = [
  "admin", "api", "app", "auth", "blog", "cdn", "cpanel", "dashboard",
  "demo", "dev", "help", "login", "mail", "news", "register", "settings",
  "signup", "support", "test", "www", "oryxos", "system", "root",
  "superuser", "platform", "manage", "portal", "secure", "ssl", "staging",
];

const DEFAULT_BLOCKED: string[] = ["porn", "gambling", "warez", "illegal"];

interface DomainRules {
  reserved: string[];
  blocked: string[];
}

async function readRules(): Promise<DomainRules> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });
  if (!setting || !setting.settingValue) {
    const seed: DomainRules = { reserved: DEFAULT_RESERVED, blocked: DEFAULT_BLOCKED };
    await db.cPanelSetting.upsert({
      where: { settingKey: SETTING_KEY },
      update: {},
      create: {
        settingKey: SETTING_KEY,
        settingValue: JSON.stringify(seed),
        settingType: "system",
      },
    });
    return seed;
  }
  try {
    const parsed = JSON.parse(setting.settingValue);
    return {
      reserved: Array.isArray(parsed.reserved) ? parsed.reserved : DEFAULT_RESERVED,
      blocked: Array.isArray(parsed.blocked) ? parsed.blocked : DEFAULT_BLOCKED,
    };
  } catch {
    return { reserved: DEFAULT_RESERVED, blocked: DEFAULT_BLOCKED };
  }
}

async function writeRules(rules: DomainRules): Promise<void> {
  await db.cPanelSetting.upsert({
    where: { settingKey: SETTING_KEY },
    update: { settingValue: JSON.stringify(rules) },
    create: {
      settingKey: SETTING_KEY,
      settingValue: JSON.stringify(rules),
      settingType: "system",
    },
  });
  appCache.delete(CACHE_KEY);
}

function parseTenantDomain(settingsJson: string | null) {
  if (!settingsJson) return null;
  try {
    const p = JSON.parse(settingsJson);
    return {
      customDomain: (p.customDomain as string) || null,
      domainStatus: (p.domainStatus as string) || null,
      domainRequestedAt: (p.domainRequestedAt as string) || null,
      domainApprovedAt: (p.domainApprovedAt as string) || null,
      domainFee: typeof p.domainFee === "number" ? p.domainFee : null,
    };
  } catch {
    return null;
  }
}

/* ── GET: list reserved + blocked + registered domains ──── */
export async function GET() {
  try {
    const cached = appCache.get<any>(CACHE_KEY);
    if (cached) return NextResponse.json(cached);

    const rules = await readRules();

    // Pull all tenants that have a customDomain set
    const tenants = await db.tenant.findMany({
      where: { settingsJson: { contains: "customDomain" } },
      select: {
        id: true,
        name: true,
        slug: true,
        plan: true,
        status: true,
        settingsJson: true,
      },
    });

    const registeredDomains = tenants
      .map((t) => {
        const d = parseTenantDomain(t.settingsJson as string | null);
        if (!d?.customDomain) return null;
        return {
          tenantId: t.id,
          tenantName: t.name,
          slug: t.slug,
          plan: t.plan,
          tenantStatus: t.status,
          domain: d.customDomain,
          status: d.domainStatus || "none",
          requestedAt: d.domainRequestedAt,
          approvedAt: d.domainApprovedAt,
          fee: d.domainFee,
        };
      })
      .filter(Boolean);

    const payload = {
      success: true,
      data: {
        reserved: rules.reserved,
        blocked: rules.blocked,
        registeredDomains,
        stats: {
          totalReserved: rules.reserved.length,
          totalBlocked: rules.blocked.length,
          totalRegistered: registeredDomains.length,
          approved: registeredDomains.filter((d) => d?.status === "approved").length,
          pending: registeredDomains.filter((d) => d?.status === "pending").length,
          rejected: registeredDomains.filter((d) => d?.status === "rejected").length,
        },
      },
    };

    appCache.set(CACHE_KEY, payload, CACHE_TTL);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[DomainRules GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── POST: add a word to reserved/blocked list ──────────── */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const word = String(body.word || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, "");
    const list = body.list === "blocked" ? "blocked" : "reserved";

    if (!word) {
      return NextResponse.json(
        { success: false, error: "Word is required" },
        { status: 400 }
      );
    }

    const rules = await readRules();
    if (rules[list].includes(word)) {
      return NextResponse.json(
        { success: false, error: `"${word}" is already in ${list} list` },
        { status: 409 }
      );
    }

    rules[list].push(word);
    rules[list].sort();
    await writeRules(rules);

    return NextResponse.json({
      success: true,
      data: { word, list, rules },
    });
  } catch (error) {
    console.error("[DomainRules POST] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── DELETE: remove a word from reserved/blocked list ───── */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const word = (searchParams.get("word") || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, "");
    const list = searchParams.get("list") === "blocked" ? "blocked" : "reserved";

    if (!word) {
      return NextResponse.json(
        { success: false, error: "Word is required (?word=)" },
        { status: 400 }
      );
    }

    const rules = await readRules();
    if (!rules[list].includes(word)) {
      return NextResponse.json(
        { success: false, error: `"${word}" not found in ${list} list` },
        { status: 404 }
      );
    }

    rules[list] = rules[list].filter((w) => w !== word);
    await writeRules(rules);

    return NextResponse.json({
      success: true,
      data: { word, list, rules },
    });
  } catch (error) {
    console.error("[DomainRules DELETE] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
