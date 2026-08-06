import { NextRequest, NextResponse } from "next/server";
import {
  readJobs,
  writeJobs,
  readApplications,
  writeApplications,
  type CareerJob,
  type CareerApplication,
} from "@/lib/careers-store";

/* ═══════════════════════════════════════════════════════════════
   Careers Single-Resource API — cpanel admin

   PUT    /api/cpanel/careers/[id]?type=application   Update application status
   PUT    /api/cpanel/careers/[id]                    Update job fields
   DELETE /api/cpanel/careers/[id]                    Delete job
   ═══════════════════════════════════════════════════════════════ */

/* ── PUT: update job fields OR update application status ──── */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const isApplication = searchParams.get("type") === "application";
    const body = await request.json();

    if (isApplication) {
      const validStatuses = [
        "pending",
        "reviewed",
        "interviewed",
        "hired",
        "rejected",
      ];
      const newStatus = String(body.status || "").toLowerCase();
      if (!validStatuses.includes(newStatus)) {
        return NextResponse.json(
          {
            success: false,
            error: `status must be one of: ${validStatuses.join(", ")}`,
          },
          { status: 400 }
        );
      }

      const apps = await readApplications();
      const idx = apps.findIndex((a) => a.id === id);
      if (idx === -1) {
        return NextResponse.json(
          { success: false, error: "Application not found" },
          { status: 404 }
        );
      }

      apps[idx] = {
        ...apps[idx],
        status: newStatus as CareerApplication["status"],
        updatedAt: new Date().toISOString(),
      };
      await writeApplications(apps);

      return NextResponse.json({
        success: true,
        data: { application: apps[idx], applications: apps },
      });
    }

    // Update job fields
    const jobs = await readJobs();
    const idx = jobs.findIndex((j) => j.id === id);
    if (idx === -1) {
      return NextResponse.json(
        { success: false, error: "Job not found" },
        { status: 404 }
      );
    }

    const updated: CareerJob = {
      ...jobs[idx],
      title: body.title ? String(body.title).trim() : jobs[idx].title,
      department: body.department
        ? String(body.department).trim()
        : jobs[idx].department,
      location: body.location
        ? String(body.location).trim()
        : jobs[idx].location,
      type: body.type ? String(body.type).toLowerCase() : jobs[idx].type,
      level: body.level ? String(body.level).toLowerCase() : jobs[idx].level,
      description:
        body.description !== undefined
          ? String(body.description).trim()
          : jobs[idx].description,
      requirements: Array.isArray(body.requirements)
        ? body.requirements.map((r: unknown) => String(r)).filter(Boolean)
        : typeof body.requirements === "string"
          ? (body.requirements as string)
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : jobs[idx].requirements,
      salary:
        body.salary !== undefined
          ? body.salary
            ? String(body.salary).trim()
            : null
          : jobs[idx].salary,
      status: body.status
        ? (["open", "closed", "draft"].includes(String(body.status).toLowerCase())
            ? (String(body.status).toLowerCase() as "open" | "closed" | "draft")
            : jobs[idx].status)
        : jobs[idx].status,
      updatedAt: new Date().toISOString(),
    };

    jobs[idx] = updated;
    await writeJobs(jobs);

    return NextResponse.json({
      success: true,
      data: { job: updated, jobs },
    });
  } catch (error) {
    console.error("[Careers PUT] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── DELETE: delete a job ─────────────────────────────────── */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobs = await readJobs();
    const idx = jobs.findIndex((j) => j.id === id);
    if (idx === -1) {
      return NextResponse.json(
        { success: false, error: "Job not found" },
        { status: 404 }
      );
    }

    const removed = jobs[idx];
    jobs.splice(idx, 1);
    await writeJobs(jobs);

    // Also remove any applications attached to this job (cleanup)
    const apps = await readApplications();
    const remainingApps = apps.filter((a) => a.jobId !== id);
    if (remainingApps.length !== apps.length) {
      await writeApplications(remainingApps);
    }

    return NextResponse.json({
      success: true,
      data: { job: removed, jobs },
    });
  } catch (error) {
    console.error("[Careers DELETE] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
