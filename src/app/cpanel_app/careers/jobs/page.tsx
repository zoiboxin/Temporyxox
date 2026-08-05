"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion, AnimatePresence } from "framer-motion";
import {
  Briefcase,
  Plus,
  Search,
  Edit,
  Trash2,
  MapPin,
  Users,
  Calendar,
  X,
  AlertTriangle,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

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

const STATUS_COLORS: Record<string, string> = {
  open: "#107C10",
  closed: "#A4262C",
  draft: "#FFB900",
};
const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  closed: "Closed",
  draft: "Draft",
};

const TYPE_LABELS: Record<string, string> = {
  "full-time": "Full-time",
  "part-time": "Part-time",
  contract: "Contract",
  internship: "Internship",
};
const LEVEL_LABELS: Record<string, string> = {
  junior: "Junior",
  mid: "Mid",
  senior: "Senior",
  lead: "Lead",
};

const TYPE_OPTIONS = ["full-time", "part-time", "contract", "internship"];
const LEVEL_OPTIONS = ["junior", "mid", "senior", "lead"];
const STATUS_OPTIONS = ["open", "closed", "draft"];

interface JobFormState {
  title: string;
  department: string;
  location: string;
  type: string;
  level: string;
  description: string;
  requirements: string; // comma separated
  salary: string;
  status: string;
}

const EMPTY_FORM: JobFormState = {
  title: "",
  department: "",
  location: "Remote",
  type: "full-time",
  level: "mid",
  description: "",
  requirements: "",
  salary: "",
  status: "open",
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

export default function JobsPage() {
  const [jobs, setJobs] = useState<CareerJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");

  const [showDialog, setShowDialog] = useState(false);
  const [editJob, setEditJob] = useState<CareerJob | null>(null);
  const [form, setForm] = useState<JobFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteJob, setDeleteJob] = useState<CareerJob | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cpanel/careers");
      const json = await res.json();
      if (json.success) {
        setJobs(json.data.jobs);
      } else {
        toast.error("Failed to load jobs");
      }
    } catch {
      toast.error("Network error loading jobs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const departments = Array.from(new Set(jobs.map((j) => j.department))).sort();
  const filtered = jobs.filter((j) => {
    const ms =
      !search ||
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.department.toLowerCase().includes(search.toLowerCase());
    const mst = statusFilter === "all" || j.status === statusFilter;
    const md = deptFilter === "all" || j.department === deptFilter;
    return ms && mst && md;
  });

  const openCreate = () => {
    setEditJob(null);
    setForm(EMPTY_FORM);
    setShowDialog(true);
  };

  const openEdit = (job: CareerJob) => {
    setEditJob(job);
    setForm({
      title: job.title,
      department: job.department,
      location: job.location,
      type: job.type,
      level: job.level,
      description: job.description,
      requirements: job.requirements.join(", "),
      salary: job.salary || "",
      status: job.status,
    });
    setShowDialog(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.department.trim()) {
      toast.error("Title and department are required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        department: form.department.trim(),
        location: form.location.trim(),
        type: form.type,
        level: form.level,
        description: form.description.trim(),
        requirements: form.requirements
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        salary: form.salary.trim() || null,
        status: form.status,
      };

      if (editJob) {
        const res = await fetch(`/api/cpanel/careers/${editJob.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (json.success) {
          setJobs(json.data.jobs);
          toast.success(`Job "${payload.title}" updated`);
          setShowDialog(false);
        } else {
          toast.error(json.error || "Failed to update job");
        }
      } else {
        const res = await fetch("/api/cpanel/careers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (json.success) {
          setJobs(json.data.jobs);
          toast.success(`Job "${payload.title}" created`);
          setShowDialog(false);
        } else {
          toast.error(json.error || "Failed to create job");
        }
      }
    } catch {
      toast.error("Network error saving job");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteJob) return;
    setActing(deleteJob.id);
    try {
      const res = await fetch(`/api/cpanel/careers/${deleteJob.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        setJobs(json.data.jobs);
        toast.success(`Job "${deleteJob.title}" deleted`);
        setDeleteJob(null);
      } else {
        toast.error(json.error || "Failed to delete job");
      }
    } catch {
      toast.error("Network error deleting job");
    } finally {
      setActing(null);
    }
  };

  const quickToggleStatus = async (job: CareerJob) => {
    setActing(job.id);
    const next = job.status === "open" ? "closed" : "open";
    try {
      const res = await fetch(`/api/cpanel/careers/${job.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const json = await res.json();
      if (json.success) {
        setJobs(json.data.jobs);
        toast.success(`Marked as ${next}`);
      } else {
        toast.error(json.error || "Failed to update status");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setActing(null);
    }
  };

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
              Open Jobs
            </h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
              <Briefcase size={14} className="text-[#0078D4]" />
              <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
                {jobs.filter((j) => j.status === "open").length} open ·{" "}
                {jobs.length} total ·{" "}
                {jobs.reduce((s, j) => s + j.applicants, 0)} applicants
              </span>
            </p>
          </div>
          <button
            onClick={openCreate}
            className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2 self-start"
          >
            <Plus className="w-4 h-4" /> New Job
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or department..."
              className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] capitalize"
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* Jobs table */}
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-5 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="h-12 bg-[#F3F2F1] dark:bg-white/5 animate-pulse rounded-[4px]"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <Briefcase className="w-12 h-12 mx-auto text-[#EDEBE9] mb-3" />
              <p className="text-sm font-semibold text-[#323130] dark:text-white mb-1">
                No jobs found
              </p>
              <p className="text-xs text-[#605E5C] dark:text-white/60 mb-4">
                {jobs.length === 0
                  ? "Create your first job opening to get started."
                  : "Try adjusting your search or filters."}
              </p>
              <button
                onClick={openCreate}
                className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2 rounded-[4px] text-sm font-semibold inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> New Job
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                    <th className="px-4 py-3 font-bold">Position</th>
                    <th className="px-4 py-3 font-bold hidden md:table-cell">
                      Department
                    </th>
                    <th className="px-4 py-3 font-bold hidden lg:table-cell">
                      Type
                    </th>
                    <th className="px-4 py-3 font-bold hidden lg:table-cell">
                      Level
                    </th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold hidden md:table-cell">
                      Location
                    </th>
                    <th className="px-4 py-3 font-bold">Applicants</th>
                    <th className="px-4 py-3 font-bold hidden xl:table-cell">
                      Created
                    </th>
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((job) => (
                    <tr
                      key={job.id}
                      className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#323130] dark:text-white">
                          {job.title}
                        </p>
                        {job.salary && (
                          <p className="text-[11px] text-[#107C10] font-bold">
                            {job.salary}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-[#605E5C] dark:text-white/60">
                        {job.department}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-xs">
                        {TYPE_LABELS[job.type] || job.type}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <span className="text-xs px-2 py-0.5 rounded-[4px] bg-[#605E5C]/10 text-[#605E5C] dark:text-white/60 capitalize">
                          {LEVEL_LABELS[job.level] || job.level}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => quickToggleStatus(job)}
                          disabled={acting === job.id}
                          title="Click to toggle open/closed"
                          className="px-2 py-1 rounded-[4px] text-[10px] font-bold uppercase transition-colors hover:opacity-80 disabled:opacity-50"
                          style={{
                            backgroundColor: `${STATUS_COLORS[job.status]}15`,
                            color: STATUS_COLORS[job.status],
                          }}
                        >
                          {STATUS_LABELS[job.status]}
                        </button>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="flex items-center gap-1 text-[#605E5C] dark:text-white/60 text-xs">
                          <MapPin className="w-3 h-3" />
                          {job.location}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1 text-[#323130] dark:text-white font-bold">
                          <Users className="w-3 h-3 text-[#0078D4]" />
                          {job.applicants}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden xl:table-cell text-[#605E5C] dark:text-white/60 text-xs">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(job.createdAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => openEdit(job)}
                            className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#0078D4] transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteJob(job)}
                            className="p-1.5 rounded-[4px] hover:bg-[#A4262C]/10 text-[#A4262C] transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Result count */}
        {!loading && filtered.length > 0 && (
          <p className="text-[11px] text-[#605E5C] dark:text-white/50 mt-3 text-center uppercase tracking-wider">
            Showing {filtered.length} of {jobs.length} jobs
          </p>
        )}
      </motion.div>

      {/* Add/Edit dialog */}
      <AnimatePresence>
        {showDialog && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => !saving && setShowDialog(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-[#252423] rounded-[4px] border border-[#EDEBE9] dark:border-white/10 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#EDEBE9] dark:border-white/10 shrink-0">
                <div>
                  <h3 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-wide">
                    {editJob ? "Edit Job" : "New Job"}
                  </h3>
                  <p className="text-[11px] text-[#605E5C] dark:text-white/60 mt-0.5">
                    {editJob
                      ? "Update the job details below"
                      : "Fill out the form to publish a new opening"}
                  </p>
                </div>
                <button
                  onClick={() => !saving && setShowDialog(false)}
                  disabled={saving}
                  className="p-2 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C] dark:text-white/60 disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form
                onSubmit={handleSave}
                className="p-6 space-y-4 overflow-y-auto scrollbar-thin"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                      Job Title *
                    </label>
                    <input
                      value={form.title}
                      onChange={(e) =>
                        setForm({ ...form, title: e.target.value })
                      }
                      required
                      placeholder="Senior Frontend Engineer"
                      className="mt-1 w-full h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                      Department *
                    </label>
                    <input
                      value={form.department}
                      onChange={(e) =>
                        setForm({ ...form, department: e.target.value })
                      }
                      required
                      placeholder="Engineering"
                      className="mt-1 w-full h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                      Location
                    </label>
                    <input
                      value={form.location}
                      onChange={(e) =>
                        setForm({ ...form, location: e.target.value })
                      }
                      placeholder="Remote"
                      className="mt-1 w-full h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                      Type
                    </label>
                    <select
                      value={form.type}
                      onChange={(e) =>
                        setForm({ ...form, type: e.target.value })
                      }
                      className="mt-1 w-full h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] capitalize"
                    >
                      {TYPE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {TYPE_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                      Level
                    </label>
                    <select
                      value={form.level}
                      onChange={(e) =>
                        setForm({ ...form, level: e.target.value })
                      }
                      className="mt-1 w-full h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] capitalize"
                    >
                      {LEVEL_OPTIONS.map((l) => (
                        <option key={l} value={l}>
                          {LEVEL_LABELS[l]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                      Salary
                    </label>
                    <input
                      value={form.salary}
                      onChange={(e) =>
                        setForm({ ...form, salary: e.target.value })
                      }
                      placeholder="$120k - $150k"
                      className="mt-1 w-full h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                      Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value })
                      }
                      className="mt-1 w-full h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] capitalize"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                    Description
                  </label>
                  <textarea
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    rows={4}
                    placeholder="Describe the role, responsibilities, and what success looks like..."
                    className="mt-1 w-full px-3 py-2 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] resize-y"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                    Requirements (comma-separated)
                  </label>
                  <textarea
                    value={form.requirements}
                    onChange={(e) =>
                      setForm({ ...form, requirements: e.target.value })
                    }
                    rows={3}
                    placeholder="5+ years React, TypeScript, Tailwind CSS, mentoring experience"
                    className="mt-1 w-full px-3 py-2 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] resize-y"
                  />
                  <p className="text-[10px] text-[#605E5C] dark:text-white/50 mt-1">
                    Separate each requirement with a comma — they will be shown
                    as bullet points.
                  </p>
                </div>

                <div className="flex justify-end gap-3 pt-2 border-t border-[#EDEBE9] dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowDialog(false)}
                    disabled={saving}
                    className="px-4 py-2 rounded-[4px] text-sm font-medium border border-[#EDEBE9] dark:border-white/10 text-[#605E5C] dark:text-white/80 hover:bg-[#F3F2F1] dark:hover:bg-white/5 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-[4px] text-sm font-semibold bg-[#0078D4] hover:bg-[#005A9E] text-white disabled:opacity-50 flex items-center gap-2"
                  >
                    {saving && (
                      <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    )}
                    {editJob ? "Save Changes" : "Create Job"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete confirmation */}
      <AnimatePresence>
        {deleteJob && (
          <div
            className="fixed inset-0 z-[101] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setDeleteJob(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#252423] rounded-[4px] border border-[#EDEBE9] dark:border-white/10 shadow-2xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-[4px] bg-[#A4262C]/10 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-[#A4262C]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-[16px] font-bold text-[#323130] dark:text-white">
                    Delete this job?
                  </h3>
                  <p className="text-sm text-[#605E5C] dark:text-white/60 mt-1">
                    You are about to delete{" "}
                    <span className="font-semibold text-[#323130] dark:text-white">
                      {deleteJob.title}
                    </span>
                    . This will also remove{" "}
                    <span className="font-semibold">
                      {deleteJob.applicants} applicant
                      {deleteJob.applicants === 1 ? "" : "s"}
                    </span>{" "}
                    tied to this job. This action cannot be undone.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-5">
                <button
                  onClick={() => setDeleteJob(null)}
                  disabled={acting === deleteJob.id}
                  className="px-4 py-2 rounded-[4px] text-sm font-medium border border-[#EDEBE9] dark:border-white/10 text-[#605E5C] dark:text-white/80 hover:bg-[#F3F2F1] dark:hover:bg-white/5 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={acting === deleteJob.id}
                  className="px-4 py-2 rounded-[4px] text-sm font-semibold bg-[#A4262C] hover:bg-[#8A1F26] text-white disabled:opacity-50 flex items-center gap-2"
                >
                  {acting === deleteJob.id && (
                    <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  )}
                  Delete Job
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
}
