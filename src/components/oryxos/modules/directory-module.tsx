"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Users as UsersIcon,
  Search,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Building2,
  Calendar,
  Network,
  LayoutGrid,
  List,
  GitBranch,
  UserCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ROLE_COLORS: Record<string, string> = {
  owner: "#5C2D91",
  admin: "#0078D4",
  manager: "#107C10",
  member: "#605E5C",
  viewer: "#605E5C",
};

const STATUS_COLORS: Record<string, string> = {
  active: "#107C10",
  "on-leave": "#FFB900",
  terminated: "#A4262C",
};

const TYPE_LABELS: Record<string, string> = {
  "full-time": "Full-time",
  "part-time": "Part-time",
  contract: "Contractor",
  intern: "Intern",
};

function getInitials(name: string): string {
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

function timeAgo(date: string): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function DirectoryModule() {
  const [view, setView] = useState<"grid" | "list" | "org">("grid");
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [selected, setSelected] = useState<any | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["directory"],
    queryFn: () => api.get<any>("/api/directory"),
  });

  const employees = data?.employees || [];
  const departments = data?.departments || [];
  const users = data?.users || [];

  const filtered = employees.filter((e: any) => {
    const matchesSearch =
      !search ||
      e.fullName.toLowerCase().includes(search.toLowerCase()) ||
      e.position?.toLowerCase().includes(search.toLowerCase()) ||
      e.email.toLowerCase().includes(search.toLowerCase());
    const matchesDept = deptFilter === "all" || e.departmentId === deptFilter;
    return matchesSearch && matchesDept;
  });

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#107C10]">
              <UsersIcon className="h-4 w-4 text-white" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Team Directory</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {employees.length} members across {departments.length} departments
          </p>
        </div>
        <div className="flex gap-1 rounded-[4px] border border-border p-0.5">
          {[
            { id: "grid", icon: LayoutGrid, label: "Grid" },
            { id: "list", icon: List, label: "List" },
            { id: "org", icon: Network, label: "Org Chart" },
          ].map((v) => (
            <button
              key={v.id}
              onClick={() => setView(v.id as any)}
              className={cn(
                "flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors",
                view === v.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <v.icon className="h-3.5 w-3.5" />
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search + filter */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, role, or email…"
            className="h-10 rounded-[4px] pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setDeptFilter("all")}
            className={cn(
              "rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors",
              deptFilter === "all"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:bg-accent"
            )}
          >
            All ({employees.length})
          </button>
          {departments.map((d: any) => (
            <button
              key={d.id}
              onClick={() => setDeptFilter(d.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors",
                deptFilter === d.id
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:bg-accent"
              )}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />
              {d.name} ({d.employeeCount})
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-[4px] border border-border bg-muted/30" />
          ))}
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((e: any) => (
            <EmployeeCard key={e.id} employee={e} onClick={() => setSelected(e)} />
          ))}
        </div>
      ) : view === "list" ? (
        <Card className="rounded-[4px]">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Name</th>
                    <th className="px-4 py-2 font-medium">Position</th>
                    <th className="hidden px-4 py-2 font-medium md:table-cell">Department</th>
                    <th className="hidden px-4 py-2 font-medium lg:table-cell">Email</th>
                    <th className="hidden px-4 py-2 font-medium lg:table-cell">Type</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((e: any) => (
                    <tr
                      key={e.id}
                      className="cursor-pointer border-b border-border/50 transition-colors hover:bg-accent/30"
                      onClick={() => setSelected(e)}
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8 rounded-[4px]">
                            <AvatarFallback className="rounded-[4px] text-[11px] font-semibold" style={{ backgroundColor: `${e.departmentColor}20`, color: e.departmentColor }}>
                              {getInitials(e.fullName)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{e.fullName}</div>
                            {e.hasAccount && <div className="text-[10px] text-[#107C10]">● Has account</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{e.position || "—"}</td>
                      <td className="hidden px-4 py-2.5 md:table-cell">
                        <Badge variant="secondary" className="rounded-[4px] text-[10px]" style={{ backgroundColor: `${e.departmentColor}15`, color: e.departmentColor }}>
                          {e.department}
                        </Badge>
                      </td>
                      <td className="hidden px-4 py-2.5 text-muted-foreground lg:table-cell">{e.email}</td>
                      <td className="hidden px-4 py-2.5 text-muted-foreground lg:table-cell">{TYPE_LABELS[e.employmentType] || e.employmentType}</td>
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-1 text-xs">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[e.status] || "#605E5C" }} />
                          <span className="capitalize">{e.status}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        // Org chart view
        <OrgChartView departments={departments} employees={filtered} onSelect={setSelected} />
      )}

      {/* Detail dialog */}
      {selected && (
        <EmployeeDetailDialog employee={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}

function EmployeeCard({ employee, onClick }: { employee: any; onClick: () => void }) {
  return (
    <Card
      className="group cursor-pointer overflow-hidden rounded-[4px] transition-all hover:-translate-y-0.5 hover:shadow-md"
      onClick={onClick}
    >
      <div className="h-1" style={{ backgroundColor: employee.departmentColor }} />
      <CardContent className="flex flex-col items-center p-4 text-center">
        <Avatar className="h-16 w-16 rounded-[4px]">
          <AvatarFallback className="rounded-[4px] text-lg font-bold" style={{ backgroundColor: `${employee.departmentColor}20`, color: employee.departmentColor }}>
            {getInitials(employee.fullName)}
          </AvatarFallback>
        </Avatar>
        <h3 className="mt-2 truncate text-sm font-semibold">{employee.fullName}</h3>
        <p className="truncate text-xs text-muted-foreground">{employee.position || "—"}</p>
        <Badge variant="secondary" className="mt-2 rounded-[4px] text-[10px]" style={{ backgroundColor: `${employee.departmentColor}15`, color: employee.departmentColor }}>
          {employee.department}
        </Badge>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[employee.status] || "#605E5C" }} />
          <span className="text-[10px] text-muted-foreground capitalize">{employee.status}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function OrgChartView({ departments, employees, onSelect }: { departments: any[]; employees: any[]; onSelect: (e: any) => void }) {
  return (
    <div className="space-y-4">
      {departments.map((dept: any) => {
        const deptEmployees = employees.filter((e: any) => e.departmentId === dept.id);
        if (deptEmployees.length === 0) return null;
        return (
          <Card key={dept.id} className="overflow-hidden rounded-[4px]">
            <div className="h-1" style={{ backgroundColor: dept.color }} />
            <CardContent className="p-4">
              {/* Department header */}
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-[4px]" style={{ backgroundColor: dept.color }}>
                  <Building2 className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{dept.name}</h3>
                  <p className="text-[10px] text-muted-foreground">{deptEmployees.length} members</p>
                </div>
              </div>
              {/* Employees in this dept */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {deptEmployees.map((e: any) => (
                  <button
                    key={e.id}
                    onClick={() => onSelect(e)}
                    className="group flex flex-col items-center rounded-[4px] border border-border bg-card p-3 transition-all hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <Avatar className="h-12 w-12 rounded-[4px]">
                      <AvatarFallback className="rounded-[4px] text-xs font-bold" style={{ backgroundColor: `${dept.color}20`, color: dept.color }}>
                        {getInitials(e.fullName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="mt-1.5 truncate text-xs font-semibold">{e.fullName}</div>
                    <div className="truncate text-[10px] text-muted-foreground">{e.position || "—"}</div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}
      {/* Unassigned */}
      {employees.filter((e: any) => !e.departmentId).length > 0 && (
        <Card className="rounded-[4px]">
          <CardContent className="p-4">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#605E5C]">
                <UserCircle className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">Unassigned</h3>
                <p className="text-[10px] text-muted-foreground">No department</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {employees.filter((e: any) => !e.departmentId).map((e: any) => (
                <button
                  key={e.id}
                  onClick={() => onSelect(e)}
                  className="group flex flex-col items-center rounded-[4px] border border-border bg-card p-3 transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Avatar className="h-12 w-12 rounded-[4px]">
                    <AvatarFallback className="rounded-[4px] text-xs font-bold bg-muted text-muted-foreground">
                      {getInitials(e.fullName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="mt-1.5 truncate text-xs font-semibold">{e.fullName}</div>
                  <div className="truncate text-[10px] text-muted-foreground">{e.position || "—"}</div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function EmployeeDetailDialog({ employee, onClose }: { employee: any; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="overflow-hidden rounded-[4px] p-0 sm:max-w-md">
        {/* Header with gradient */}
        <div className="relative h-20" style={{ background: `linear-gradient(135deg, ${employee.departmentColor}, ${employee.departmentColor}80)` }}>
          <button
            onClick={onClose}
            className="absolute right-3 top-3 rounded-[4px] bg-white/20 px-2 py-1 text-xs text-white backdrop-blur hover:bg-white/30"
          >
            Close
          </button>
        </div>
        <div className="px-6 pb-6">
          {/* Avatar */}
          <div className="-mt-10 flex justify-center">
            <Avatar className="h-20 w-20 rounded-[4px] border-4 border-background">
              <AvatarFallback className="rounded-[4px] text-2xl font-bold" style={{ backgroundColor: `${employee.departmentColor}20`, color: employee.departmentColor }}>
                {getInitials(employee.fullName)}
              </AvatarFallback>
            </Avatar>
          </div>

          {/* Name + position */}
          <div className="mt-3 text-center">
            <h2 className="text-xl font-bold">{employee.fullName}</h2>
            <p className="text-sm text-muted-foreground">{employee.position || "Team Member"}</p>
            <Badge variant="secondary" className="mt-2 rounded-[4px] text-[10px]" style={{ backgroundColor: `${employee.departmentColor}15`, color: employee.departmentColor }}>
              {employee.department}
            </Badge>
          </div>

          {/* Info */}
          <div className="mt-5 space-y-2.5">
            <InfoRow icon={Mail} label="Email" value={employee.email} />
            {employee.phone && <InfoRow icon={Phone} label="Phone" value={employee.phone} />}
            {employee.location && <InfoRow icon={MapPin} label="Location" value={employee.location} />}
            <InfoRow icon={Briefcase} label="Employment" value={TYPE_LABELS[employee.employmentType] || employee.employmentType} />
            {employee.hireDate && <InfoRow icon={Calendar} label="Joined" value={timeAgo(employee.hireDate)} />}
            <InfoRow icon={UserCircle} label="Status" value={employee.status} statusColor={STATUS_COLORS[employee.status]} />
          </div>

          {/* Quick actions */}
          <div className="mt-5 flex gap-2">
            <Button size="sm" className="flex-1 rounded-[4px] bg-primary" onClick={() => window.location.assign(`mailto:${employee.email}`)}>
              <Mail className="mr-1.5 h-4 w-4" />
              Email
            </Button>
            {employee.phone && (
              <Button size="sm" variant="outline" className="flex-1 rounded-[4px]">
                <Phone className="mr-1.5 h-4 w-4" />
                Call
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InfoRow({ icon: Icon, label, value, statusColor }: { icon: any; label: string; value: string; statusColor?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[4px] border border-border/60 bg-card px-3 py-2">
      <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-muted">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      </div>
      <div className="flex-1">
        <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="flex items-center gap-1.5 text-sm font-medium capitalize">
          {statusColor && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: statusColor }} />}
          {value}
        </div>
      </div>
    </div>
  );
}
