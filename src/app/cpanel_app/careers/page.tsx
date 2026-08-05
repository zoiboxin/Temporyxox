"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import {
  Briefcase,
  Plus,
  Users,
  FileText,
  TrendingUp,
  ArrowRight,
  Mail,
  Calendar,
  Building2,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import Link from "next/link";

interface CareerJob {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  level: string;
  description: string;
  requirements: string[];
  salary: string | null;
  status: "open" | "closed" | "draft";
  applicants: number;
  createdAt: string;
  updatedAt: string;
}

interface CareerApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  department: string;
  fullName: string;
  email: string;
  phone: string;
  resumeUrl: string;
  coverLetter: string;
  portfolio: string;
  experience: string;
  status: "pending" | "reviewed" | "interviewed" | "hired" | "rejected";
  appliedAt: string;
  updatedAt: string;
}

interface Stats {
  totalJobs: number;
  openJobs: number;
  closedJobs: number;
  draftJobs: number;
  totalApplications: number;
  pendingApplications: number;
  reviewedApplications: number;
  interviewedApplications: number;
  hiredApplications: number;
  rejectedApplications: number;
  totalApplicants: number;
}

const STATUS_CONFIG: Record<
  string,
  { color: string; bg: string; label: string }
> = {
  open: { color: "#107C10", bg: "#107C1015", label: "Open" },
  closed: { color: "#A4262C", bg: "#A4262C15", label: "Closed" },
  draft: { color: "#FFB900", bg: "#FFB90015", label: "Draft" },
};

const APP_STATUS_CONFIG: Record<
  string,
  { color: string; bg: string; label: string }
> = {
  pending: { color: "#FFB900", bg: "#FFB90015", label: "Pending" },
  reviewed: { color: "#0078D4", bg: "#0078D415", label: "Reviewed" },
  interviewed: { color: "#5C2D91", bg: "#5C2D9115", label: "Interviewed" },
  hired: { color: "#107C10", bg: "#107C1015", label: "Hired" },
  rejected: { color: "#A4262C", bg: "#A4262C15", label: "Rejected" },
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function CareersDashboardPage() {
  const [jobs, setJobs] = useState<CareerJob[]>([]);
  const [applications, setApplications] = useState<CareerApplication[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cpanel/careers");
      const json = await res.json();
      if (json.success) {
        setJobs(json.data.jobs);
        setApplications(json.data.applications);
        setStats(json.data.stats);
      } else {
        toast.error("Failed to load careers data");
      }
    } catch {
      toast.error("Network error loading careers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const recentJobs = jobs.slice(0, 6);
  const recentApps = applications.slice(0, 5);

  const statCards = [
    {
      label: "Total Jobs",
      value: stats?.totalJobs ?? 0,
      icon: Briefcase,
      color: "bg-[#0078D4]/10 text-[#0078D4]",
      hint: `${stats?.closedJobs ?? 0} closed · ${stats?.draftJobs ?? 0} drafts`,
    },
    {
      label: "Open Positions",
      value: stats?.openJobs ?? 0,
      icon: Plus,
      color: "bg-[#107C10]/10 text-[#107C10]",
      hint: "Accepting applications",
    },
    {
      label: "Total Applications",
      value: stats?.totalApplications ?? 0,
      icon: Users,
      color: "bg-[#5C2D91]/10 text-[#5C2D91]",
      hint: `${stats?.totalApplicants ?? 0} total applicants`,
    },
    {
      label: "Pending Review",
      value: stats?.pendingApplications ?? 0,
      icon: FileText,
      color: "bg-[#FFB900]/10 text-[#FFB900]",
      hint: `${stats?.interviewedApplications ?? 0} interviewed`,
    },
  ];

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">
              Careers Dashboard
            </h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
              <Briefcase size={14} className="text-[#0078D4]" />
              <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
                {stats?.openJobs ?? 0} open positions ·{" "}
                {stats?.totalApplications ?? 0} applications ·{" "}
                {stats?.pendingApplications ?? 0} pending review
              </span>
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/cpanel_app/careers/jobs"
              className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Manage Jobs
            </Link>
            <Link
              href="/cpanel_app/careers/review"
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 text-[#323130] dark:text-white hover:bg-[#F3F2F1] dark:hover:bg-white/5 px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2"
            >
              <FileText className="w-4 h-4" /> Review Applications
            </Link>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {statCards.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div
                className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}
              >
                <s.icon className="w-5 h-5" />
              </div>
              <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">
                {s.label}
              </p>
              {loading ? (
                <div className="h-8 w-16 bg-[#F3F2F1] dark:bg-white/5 animate-pulse rounded-[4px]" />
              ) : (
                <p className="text-[28px] font-bold text-[#323130] dark:text-white leading-none">
                  {s.value}
                </p>
              )}
              <p className="text-[11px] text-[#605E5C] dark:text-white/50 mt-2">
                {s.hint}
              </p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Jobs Table */}
          <div className="lg:col-span-2 bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDEBE9] dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#0078D4]" />
                <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-wider">
                  Recent Jobs
                </h2>
              </div>
              <Link
                href="/cpanel_app/careers/jobs"
                className="text-[11px] font-bold text-[#0078D4] hover:text-[#005A9E] uppercase tracking-wider flex items-center gap-1"
              >
                View All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-5 space-y-3">
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className="h-12 bg-[#F3F2F1] dark:bg-white/5 animate-pulse rounded-[4px]"
                    />
                  ))}
                </div>
              ) : recentJobs.length === 0 ? (
                <div className="p-10 text-center">
                  <Briefcase className="w-10 h-10 mx-auto text-[#EDEBE9] mb-2" />
                  <p className="text-sm text-[#605E5C] dark:text-white/60">
                    No jobs yet. Create your first one.
                  </p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                      <th className="px-5 py-3 font-bold">Position</th>
                      <th className="px-5 py-3 font-bold hidden md:table-cell">
                        Department
                      </th>
                      <th className="px-5 py-3 font-bold">Status</th>
                      <th className="px-5 py-3 font-bold hidden md:table-cell">
                        Applicants
                      </th>
                      <th className="px-5 py-3 font-bold hidden lg:table-cell">
                        Created
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentJobs.map((job) => {
                      const sc = STATUS_CONFIG[job.status];
                      return (
                        <tr
                          key={job.id}
                          className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors"
                        >
                          <td className="px-5 py-3">
                            <p className="font-semibold text-[#323130] dark:text-white">
                              {job.title}
                            </p>
                            <p className="text-[11px] text-[#605E5C] capitalize">
                              {job.type} · {job.level}
                            </p>
                          </td>
                          <td className="px-5 py-3 hidden md:table-cell text-[#605E5C] dark:text-white/60">
                            {job.department}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className="px-2 py-1 rounded-[4px] text-[10px] font-bold uppercase"
                              style={{
                                backgroundColor: sc.bg,
                                color: sc.color,
                              }}
                            >
                              {sc.label}
                            </span>
                          </td>
                          <td className="px-5 py-3 hidden md:table-cell">
                            <span className="flex items-center gap-1 text-[#323130] dark:text-white font-bold">
                              <Users className="w-3 h-3" />
                              {job.applicants}
                            </span>
                          </td>
                          <td className="px-5 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-xs">
                            {formatDate(job.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Recent Applications */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDEBE9] dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0078D4]" />
                <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-wider">
                  Recent Applications
                </h2>
              </div>
              <Link
                href="/cpanel_app/careers/review"
                className="text-[11px] font-bold text-[#0078D4] hover:text-[#005A9E] uppercase tracking-wider flex items-center gap-1"
              >
                All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="max-h-[460px] overflow-y-auto scrollbar-thin">
              {loading ? (
                <div className="p-5 space-y-3">
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className="h-16 bg-[#F3F2F1] dark:bg-white/5 animate-pulse rounded-[4px]"
                    />
                  ))}
                </div>
              ) : recentApps.length === 0 ? (
                <div className="p-10 text-center">
                  <Users className="w-10 h-10 mx-auto text-[#EDEBE9] mb-2" />
                  <p className="text-sm text-[#605E5C] dark:text-white/60">
                    No applications yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#EDEBE9]/50 dark:divide-white/5">
                  {recentApps.map((app) => {
                    const sc = APP_STATUS_CONFIG[app.status];
                    return (
                      <div
                        key={app.id}
                        className="p-4 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="font-bold text-[#323130] dark:text-white text-sm">
                            {app.fullName}
                          </p>
                          <span
                            className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase shrink-0"
                            style={{
                              backgroundColor: sc.bg,
                              color: sc.color,
                            }}
                          >
                            {sc.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#605E5C] dark:text-white/60 flex items-center gap-1 mb-1">
                          <Briefcase className="w-3 h-3" />
                          {app.jobTitle}
                        </p>
                        <div className="flex items-center gap-3 text-[10px] text-[#605E5C] dark:text-white/50">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {app.email}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(app.appliedAt)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick stats footer */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: "Reviewed",
              value: stats?.reviewedApplications ?? 0,
              icon: FileText,
              color: "text-[#0078D4]",
            },
            {
              label: "Interviewed",
              value: stats?.interviewedApplications ?? 0,
              icon: Users,
              color: "text-[#5C2D91]",
            },
            {
              label: "Hired",
              value: stats?.hiredApplications ?? 0,
              icon: TrendingUp,
              color: "text-[#107C10]",
            },
            {
              label: "Departments",
              value: new Set(jobs.map((j) => j.department)).size,
              icon: Building2,
              color: "text-[#D83B01]",
            },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.05 }}
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 flex items-center gap-3"
            >
              <s.icon className={`w-5 h-5 ${s.color}`} />
              <div>
                <p className="text-[10px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                  {s.label}
                </p>
                <p className="text-[18px] font-bold text-[#323130] dark:text-white leading-none mt-0.5">
                  {s.value}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
