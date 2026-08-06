import { NextRequest, NextResponse } from "next/server";
import {
  readJobs,
  writeJobs,
  readApplications,
  writeApplications,
  genId,
  type CareerApplication,
} from "@/lib/careers-store";

/* ═══════════════════════════════════════════════════════════════
   Public Apply API — /api/careers/apply

   No auth required. Anyone visiting the marketing careers page
   can submit an application here.

   POST /api/careers/apply
        body: { jobId, fullName, email, phone, resumeUrl,
                coverLetter, portfolio, experience }
        → { success, data: { application } }
   ═══════════════════════════════════════════════════════════════ */

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/* ── POST: submit an application ──────────────────────────── */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const jobId = String(body.jobId || "").trim();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const resumeUrl = String(body.resumeUrl || "").trim();
    const coverLetter = String(body.coverLetter || "").trim();
    const portfolio = String(body.portfolio || "").trim();
    const experience = String(body.experience || "").trim();

    // Required field validation
    if (!jobId) {
      return NextResponse.json(
        { success: false, error: "Job ID is required" },
        { status: 400 }
      );
    }
    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { success: false, error: "Full name is required" },
        { status: 400 }
      );
    }
    if (!email || !isValidEmail(email)) {
      return NextResponse.json(
        { success: false, error: "A valid email is required" },
        { status: 400 }
      );
    }
    if (!resumeUrl || !isValidUrl(resumeUrl)) {
      return NextResponse.json(
        {
          success: false,
          error: "Resume URL is required and must be a valid URL",
        },
        { status: 400 }
      );
    }

    // Portfolio URL (optional) must be valid if provided
    if (portfolio && !isValidUrl(portfolio)) {
      return NextResponse.json(
        { success: false, error: "Portfolio URL must be a valid URL" },
        { status: 400 }
      );
    }

    // Look up the job
    const jobs = await readJobs();
    const job = jobs.find((j) => j.id === jobId);
    if (!job) {
      return NextResponse.json(
        { success: false, error: "Job not found" },
        { status: 404 }
      );
    }
    if (job.status !== "open") {
      return NextResponse.json(
        {
          success: false,
          error: "This job is no longer accepting applications",
        },
        { status: 409 }
      );
    }

    // Create the application
    const apps = await readApplications();
    const now = new Date().toISOString();
    const newApp: CareerApplication = {
      id: genId("app"),
      jobId: job.id,
      jobTitle: job.title,
      department: job.department,
      fullName,
      email,
      phone,
      resumeUrl,
      coverLetter,
      portfolio,
      experience,
      status: "pending",
      appliedAt: now,
      updatedAt: now,
    };

    apps.push(newApp);
    await writeApplications(apps);

    // Increment the job applicant count
    const jobIdx = jobs.findIndex((j) => j.id === jobId);
    if (jobIdx !== -1) {
      jobs[jobIdx] = {
        ...jobs[jobIdx],
        applicants: (jobs[jobIdx].applicants || 0) + 1,
        updatedAt: now,
      };
      await writeJobs(jobs);
    }

    return NextResponse.json({
      success: true,
      data: {
        application: newApp,
        message: "Application submitted successfully",
      },
    });
  } catch (error) {
    console.error("[Careers Apply POST] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
