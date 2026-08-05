import { NextResponse } from "next/server";
import { appCache } from "@/lib/cache";
import { readJobs, PUBLIC_CACHE_KEY } from "@/lib/careers-store";

/* ═══════════════════════════════════════════════════════════════
   Public Jobs API — /api/careers/jobs

   No auth required. Powers the marketing careers page list.

   GET /api/careers/jobs
       → { success, data: jobs[] }   (only status === "open")
   ═══════════════════════════════════════════════════════════════ */

const CACHE_TTL = 30_000;

export async function GET() {
  try {
    const cached = appCache.get<any>(PUBLIC_CACHE_KEY);
    if (cached) return NextResponse.json(cached);

    // readJobs() will seed on first access, so we always get real data
    const allJobs = await readJobs();

    // Only expose open jobs publicly. Strip applicant counts / internal fields.
    const publicJobs = allJobs
      .filter((j) => j.status === "open")
      .map((j) => ({
        id: j.id,
        title: j.title,
        department: j.department,
        location: j.location,
        type: j.type,
        level: j.level,
        description: j.description,
        requirements: j.requirements,
        salary: j.salary,
        status: j.status,
        createdAt: j.createdAt,
      }));

    const payload = {
      success: true,
      data: publicJobs,
    };

    appCache.set(PUBLIC_CACHE_KEY, payload, CACHE_TTL);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[Careers Jobs GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
