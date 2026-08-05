import { db } from "@/lib/db";
import { randomBytes, timingSafeEqual, scryptSync } from "crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "oryxos_session";
const SESSION_TTL_DAYS = 7;

// ---------- Password hashing (scrypt-based, no external deps) ----------

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptHash(password, salt);
  return `scrypt$${salt}$${hash}`;
}

function scryptHash(password: string, salt: string): string {
  // Simple PBKDF2-like derivation using Node crypto
  return scryptSync(password, salt, 64).toString("hex");
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [scheme, salt, hash] = stored.split("$");
    if (scheme !== "scrypt" || !salt || !hash) return false;
    const test = scryptHash(password, salt);
    const a = Buffer.from(test, "hex");
    const b = Buffer.from(hash, "hex");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export { hashPassword };

// ---------- Session management ----------

export async function createSession(userId: string, userAgent?: string, ip?: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_TTL_DAYS);

  const session = await db.session.create({
    data: { userId, token, userAgent, ip, expiresAt },
  });

  return { token, expiresAt, session };
}

export async function getSessionFromCookie(): Promise<{
  user: (Awaited<ReturnType<typeof db.user.findUnique>> & {
    tenant: Awaited<ReturnType<typeof db.tenant.findUnique>>;
  }) | null;
}> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return { user: null };

    const session = await db.session.findUnique({
      where: { token },
      include: {
        user: {
          include: { tenant: true },
        },
      },
    });

    if (!session) return { user: null };
    if (session.expiresAt < new Date()) {
      await db.session.delete({ where: { id: session.id } }).catch(() => {});
      return { user: null };
    }

    return { user: session.user as any };
  } catch {
    return { user: null };
  }
}

export async function destroySession(token: string) {
  try {
    await db.session.delete({ where: { token } });
  } catch {}
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const SESSION_TTL = SESSION_TTL_DAYS;
