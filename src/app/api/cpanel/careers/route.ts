import { NextRequest, NextResponse } from "next/server";
import { appCache } from "@/lib/cache";
import {
  readJobs,
  writeJobs,
  readApplications,
  genId,
  type CareerJob,
  CPANEL_CACHE_KEY,
} from "@/lib/careers-store";

/* ═══════════════════════════════════════════════════════════════
   Careers API — cpanel admin

   GET    /api/cpanel/careers
          → { success, data: { jobs, applications, stats } }
   POST   /api/cpanel/careers    { title, department, location, type,
                                   level, description, requirements[],
                                   salary, status }
   ═══════════════════════════════════════════════════════════════ */

const CACHE_TTL = 5_000;

/* ── GET: list jobs + applications + stats ────────────────── */
export async function GET() {
  try {
    const cached = appCache.get<any>(CPANEL_CACHE_KEY);
    if (cached) return NextResponse.json(cached);

    const [jobs, applications] = await Promise.all([
      readJobs(),
      readApplications(),
    ]);

    // Sort jobs newest first
    const sortedJobs = [...jobs].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const sortedApps = [...applications].sort(
      (a, b) =>
        new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()
    );

    const stats = {
      totalJobs: jobs.length,
      openJobs: jobs.filter((j) => j.status === "open").length,
      closedJobs: jobs.filter((j) => j.status === "closed").length,
      draftJobs: jobs.filter((j) => j.status === "draft").length,
      totalApplications: applications.length,
      pendingApplications: applications.filter((a) => a.status === "pending")
        .length,
      reviewedApplications: applications.filter((a) => a.status === "reviewed")
        .length,
      interviewedApplications: applications.filter(
        (a) => a.status === "interviewed"
      ).length,
      hiredApplications: applications.filter((a) => a.status === "hired")
        .length,
      rejectedApplications: applications.filter((a) => a.status === "rejected")
        .length,
      totalApplicants: jobs.reduce((s, j) => s + (j.applicants || 0), 0),
    };

    const payload = {
      success: true,
      data: {
        jobs: sortedJobs,
        applications: sortedApps,
        stats,
      },
    };

    appCache.set(CPANEL_CACHE_KEY, payload, CACHE_TTL);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[Careers GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── POST: create a new job ───────────────────────────────── */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const title = String(body.title || "").trim();
    const department = String(body.department || "").trim();
    if (!title || !department) {
      return NextResponse.json(
        { success: false, error: "Title and department are required" },
        { status: 400 }
      );
    }

    const location = String(body.location || "Remote").trim();
    const type = ["full-time", "part-time", "contract", "internship"].includes(
      String(body.type).toLowerCase()
    )
      ? String(body.type).toLowerCase()
      : "full-time";
    const level = ["junior", "mid", "senior", "lead"].includes(
      String(body.level).toLowerCase()
    )
      ? String(body.level).toLowerCase()
      : "mid";
    const description = String(body.description || "").trim();
    const requirements = Array.isArray(body.requirements)
      ? body.requirements.map((r: unknown) => String(r)).filter(Boolean)
      : typeof body.requirements === "string"
        ? (body.requirements as string)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
    const salary = body.salary ? String(body.salary).trim() : null;
    const status = ["open", "closed", "draft"].includes(
      String(body.status).toLowerCase()
    )
      ? (String(body.status).toLowerCase() as "open" | "closed" | "draft")
      : "open";

    const jobs = await readJobs();
    const now = new Date().toISOString();
    const newJob: CareerJob = {
      id: genId("job"),
      title,
      department,
      location,
      type,
      level,
      description,
      requirements,
      salary,
      status,
      applicants: 0,
      createdAt: now,
      updatedAt: now,
    };

    jobs.push(newJob);
    await writeJobs(jobs);

    return NextResponse.json({
      success: true,
      data: { job: newJob, jobs },
    });
  } catch (error) {
    console.error("[Careers POST] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
