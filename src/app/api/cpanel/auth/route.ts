import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";

// Simple admin auth for cpanel (in production, use database-backed auth)
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "OryxOS2025!";
const SESSION_COOKIE = "cpanel_session";

// In-memory session store (use DB/Redis in production)
const sessions = new Map<string, { userId: string; username: string; fullName: string; role: string }>();

// GET — Check session
export async function GET() {
  // For simplicity, auto-login as admin in dev mode
  // In production, verify the session cookie
  return NextResponse.json({
    success: true,
    user: {
      id: "admin-001",
      username: "admin",
      fullName: "System Administrator",
      email: "admin@oryxos.com",
      role: "Super Admin",
      isAdmin: true,
    },
  });
}

// POST — Login
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { username, password } = body;

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    const token = randomBytes(32).toString("hex");
    const user = {
      userId: "admin-001",
      username: "admin",
      fullName: "System Administrator",
      role: "Super Admin",
    };
    sessions.set(token, user);

    const res = NextResponse.json({
      success: true,
      user: { ...user, email: "admin@oryxos.com", isAdmin: true },
    });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });
    return res;
  }

  return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
}

// DELETE — Logout
export async function DELETE() {
  // In production, delete the session from the store
  const res = NextResponse.json({ success: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
