"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Contact as ContactIcon,
  Users,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Star,
  Building2,
  User,
  Tag,
  Upload,
  Download,
  Printer,
  Filter,
  X,
  ChevronDown,
  Globe,
  Briefcase,
  Heart,
  MessageSquare,
  Calendar,
  FileText,
  Grid3x3,
  List as ListIcon,
} from "lucide-react";
import { ModuleHeader, StatCard, OFFICE } from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";

interface PhoneEntry {
  label: string;
  number: string;
}

interface AddressEntry {
  label: string;
  line1: string;
  city: string;
  country: string;
}

interface PersonContact {
  id: string;
  type: "person";
  firstName: string;
  lastName: string;
  email: string;
  phones: PhoneEntry[];
  jobTitle: string;
  companyId: string | null;
  favorite: boolean;
  tags: string[];
  addresses: AddressEntry[];
  website?: string;
  notes: string;
  avatarColor: string;
  createdAt: string;
}

interface CompanyContact {
  id: string;
  type: "company";
  name: string;
  email: string;
  phones: PhoneEntry[];
  industry: string;
  employees: number;
  revenue: number;
  favorite: boolean;
  tags: string[];
  addresses: AddressEntry[];
  website?: string;
  notes: string;
  logoColor: string;
  createdAt: string;
}

type AnyContact = PersonContact | CompanyContact;

const AVATAR_COLORS = ["#0078D4", "#5C2D91", "#107C10", "#D83B01", "#008575", "#A4262C", "#FFB900", "#6264A7"];

const TAG_COLORS: Record<string, string> = {
  vip: "#FFB900",
  customer: "#0078D4",
  partner: "#5C2D91",
  supplier: "#D83B01",
  lead: "#107C10",
  prospect: "#008575",
  investor: "#A4262C",
};

const mockPersons: PersonContact[] = [
  {
    id: "p1",
    type: "person",
    firstName: "Aisha",
    lastName: "Al-Mansouri",
    email: "aisha@almansouri.com",
    phones: [{ label: "Mobile", number: "+971 50 123 4567" }, { label: "Office", number: "+971 4 555 0100" }],
    jobTitle: "CEO",
    companyId: "c1",
    favorite: true,
    tags: ["vip", "customer"],
    addresses: [{ label: "HQ", line1: "Sheikh Zayed Road", city: "Dubai", country: "UAE" }],
    website: "https://almansouri.com",
    notes: "Key decision-maker. Prefers email communication.",
    avatarColor: AVATAR_COLORS[0],
    createdAt: "2025-01-15",
  },
  {
    id: "p2",
    type: "person",
    firstName: "Bilal",
    lastName: "Rahman",
    email: "bilal@techcorp.io",
    phones: [{ label: "Mobile", number: "+971 55 987 6543" }],
    jobTitle: "CTO",
    companyId: "c2",
    favorite: false,
    tags: ["partner"],
    addresses: [{ label: "Office", line1: "Internet City", city: "Dubai", country: "UAE" }],
    notes: "",
    avatarColor: AVATAR_COLORS[1],
    createdAt: "2025-02-20",
  },
  {
    id: "p3",
    type: "person",
    firstName: "Chen",
    lastName: "Wei",
    email: "chen.wei@chinatrading.cn",
    phones: [{ label: "Office", number: "+86 21 8888 1234" }, { label: "Mobile", number: "+86 138 0013 8000" }],
    jobTitle: "Procurement Manager",
    companyId: "c3",
    favorite: true,
    tags: ["supplier"],
    addresses: [{ label: "Office", line1: "Pudong District", city: "Shanghai", country: "China" }],
    notes: "Supplier for electronics components.",
    avatarColor: AVATAR_COLORS[2],
    createdAt: "2025-03-10",
  },
  {
    id: "p4",
    type: "person",
    firstName: "Diego",
    lastName: "Santos",
    email: "diego@brasilinvest.com.br",
    phones: [{ label: "Mobile", number: "+55 11 98765 4321" }],
    jobTitle: "Investment Analyst",
    companyId: null,
    favorite: false,
    tags: ["investor", "lead"],
    addresses: [{ label: "Office", line1: "Av. Paulista", city: "São Paulo", country: "Brazil" }],
    notes: "Interested in Series B.",
    avatarColor: AVATAR_COLORS[3],
    createdAt: "2025-04-05",
  },
  {
    id: "p5",
    type: "person",
    firstName: "Eva",
    lastName: "Müller",
    email: "eva.mueller@germaneng.de",
    phones: [{ label: "Office", number: "+49 30 1234 5678" }],
    jobTitle: "Engineering Lead",
    companyId: "c4",
    favorite: false,
    tags: ["partner"],
    addresses: [{ label: "Office", line1: "Friedrichstraße", city: "Berlin", country: "Germany" }],
    notes: "",
    avatarColor: AVATAR_COLORS[4],
    createdAt: "2025-05-12",
  },
  {
    id: "p6",
    type: "person",
    firstName: "Farah",
    lastName: "Aziz",
    email: "farah@saudiconsult.sa",
    phones: [{ label: "Mobile", number: "+966 50 555 1234" }, { label: "Office", number: "+966 11 555 0000" }],
    jobTitle: "Senior Consultant",
    companyId: null,
    favorite: true,
    tags: ["vip", "prospect"],
    addresses: [{ label: "Office", line1: "King Fahd Road", city: "Riyadh", country: "Saudi Arabia" }],
    notes: "Potential large contract.",
    avatarColor: AVATAR_COLORS[5],
    createdAt: "2025-06-18",
  },
];

const mockCompanies: CompanyContact[] = [
  {
    id: "c1",
    type: "company",
    name: "Al Mansouri Holdings",
    email: "info@almansouri.com",
    phones: [{ label: "Main", number: "+971 4 555 0100" }],
    industry: "Real Estate",
    employees: 500,
    revenue: 250000000,
    favorite: true,
    tags: ["customer", "vip"],
    addresses: [{ label: "HQ", line1: "Sheikh Zayed Road", city: "Dubai", country: "UAE" }],
    website: "https://almansouri.com",
    notes: "Long-term strategic customer.",
    logoColor: AVATAR_COLORS[0],
    createdAt: "2025-01-15",
  },
  {
    id: "c2",
    type: "company",
    name: "TechCorp International",
    email: "hello@techcorp.io",
    phones: [{ label: "Main", number: "+971 4 555 0200" }],
    industry: "Information Technology",
    employees: 120,
    revenue: 45000000,
    favorite: false,
    tags: ["partner"],
    addresses: [{ label: "HQ", line1: "Internet City", city: "Dubai", country: "UAE" }],
    website: "https://techcorp.io",
    notes: "Integration partner.",
    logoColor: AVATAR_COLORS[1],
    createdAt: "2025-02-20",
  },
  {
    id: "c3",
    type: "company",
    name: "China Trading Co.",
    email: "sales@chinatrading.cn",
    phones: [{ label: "Main", number: "+86 21 8888 1234" }],
    industry: "Manufacturing",
    employees: 1200,
    revenue: 580000000,
    favorite: true,
    tags: ["supplier"],
    addresses: [{ label: "HQ", line1: "Pudong District", city: "Shanghai", country: "China" }],
    notes: "Primary electronics supplier.",
    logoColor: AVATAR_COLORS[2],
    createdAt: "2025-03-10",
  },
  {
    id: "c4",
    type: "company",
    name: "German Engineering GmbH",
    email: "info@germaneng.de",
    phones: [{ label: "Main", number: "+49 30 1234 5678" }],
    industry: "Engineering",
    employees: 350,
    revenue: 120000000,
    favorite: false,
    tags: ["partner"],
    addresses: [{ label: "HQ", line1: "Friedrichstraße", city: "Berlin", country: "Germany" }],
    website: "https://germaneng.de",
    notes: "Hardware partner.",
    logoColor: AVATAR_COLORS[4],
    createdAt: "2025-05-12",
  },
];

export function ContactsModule() {
  const [persons, setPersons] = useState<PersonContact[]>(mockPersons);
  const [companies, setCompanies] = useState<CompanyContact[]>(mockCompanies);
  const [view, setView] = useState<"persons" | "companies">("persons");
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AnyContact | null>(null);
  const [detail, setDetail] = useState<AnyContact | null>(null);

  // Toolbar primary action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "contacts") {
        setEditing(null);
        setDialogOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    persons.forEach((p) => p.tags.forEach((t) => set.add(t)));
    companies.forEach((c) => c.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [persons, companies]);

  const filteredPersons = useMemo(() => {
    return persons.filter((p) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !`${p.firstName} ${p.lastName}`.toLowerCase().includes(q) &&
          !p.email.toLowerCase().includes(q) &&
          !p.jobTitle.toLowerCase().includes(q)
        )
          return false;
      }
      if (tagFilter !== "all" && !p.tags.includes(tagFilter)) return false;
      if (onlyFavorites && !p.favorite) return false;
      return true;
    });
  }, [persons, search, tagFilter, onlyFavorites]);

  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !c.name.toLowerCase().includes(q) &&
          !c.email.toLowerCase().includes(q) &&
          !c.industry.toLowerCase().includes(q)
        )
          return false;
      }
      if (tagFilter !== "all" && !c.tags.includes(tagFilter)) return false;
      if (onlyFavorites && !c.favorite) return false;
      return true;
    });
  }, [companies, search, tagFilter, onlyFavorites]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleFavorite = (id: string) => {
    setPersons((prev) =>
      prev.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p))
    );
    setCompanies((prev) =>
      prev.map((c) => (c.id === id ? { ...c, favorite: !c.favorite } : c))
    );
  };

  const handleSave = (data: AnyContact) => {
    if (editing) {
      if (data.type === "person") {
        setPersons((prev) => prev.map((p) => (p.id === editing.id ? (data as PersonContact) : p)));
      } else {
        setCompanies((prev) => prev.map((c) => (c.id === editing.id ? (data as CompanyContact) : c)));
      }
      toast.success("Contact updated");
    } else {
      if (data.type === "person") {
        setPersons((prev) => [{ ...data, id: `p${Date.now()}` } as PersonContact, ...prev]);
      } else {
        setCompanies((prev) => [{ ...data, id: `c${Date.now()}` } as CompanyContact, ...prev]);
      }
      toast.success("Contact created");
    }
    setDialogOpen(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    setPersons((prev) => prev.filter((p) => p.id !== id));
    setCompanies((prev) => prev.filter((c) => c.id !== id));
    if (detail?.id === id) setDetail(null);
    toast.success("Contact deleted");
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) return;
    setPersons((prev) => prev.filter((p) => !selected.has(p.id)));
    setCompanies((prev) => prev.filter((c) => !selected.has(c.id)));
    toast.success(`Deleted ${selected.size} contacts`);
    setSelected(new Set());
  };

  const handleCSVExport = () => {
    const list = view === "persons" ? filteredPersons : filteredCompanies;
    if (list.length === 0) {
      toast.error("No contacts to export");
      return;
    }
    const headers = view === "persons"
      ? ["First Name", "Last Name", "Email", "Phone", "Job Title", "Tags"]
      : ["Name", "Email", "Phone", "Industry", "Employees", "Tags"];
    const rows = list.map((c: any) =>
      view === "persons"
        ? [c.firstName, c.lastName, c.email, c.phones[0]?.number || "", c.jobTitle, c.tags.join("|")]
        : [c.name, c.email, c.phones[0]?.number || "", c.industry, c.employees, c.tags.join("|")]
    );
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `contacts-${view}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${list.length} contacts`);
  };

  const handleCSVImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv";
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = String(ev.target?.result || "");
        const lines = text.split("\n").filter(Boolean);
        if (lines.length < 2) {
          toast.error("CSV is empty");
          return;
        }
        const imported: PersonContact[] = lines.slice(1).map((line, i) => {
          const cols = line.split(",").map((c) => c.replace(/^"|"$/g, ""));
          return {
            id: `p_imp_${Date.now()}_${i}`,
            type: "person",
            firstName: cols[0] || "Imported",
            lastName: cols[1] || "",
            email: cols[2] || "",
            phones: cols[3] ? [{ label: "Main", number: cols[3] }] : [],
            jobTitle: cols[4] || "",
            companyId: null,
            favorite: false,
            tags: cols[5] ? cols[5].split("|") : [],
            addresses: [],
            notes: "",
            avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
            createdAt: new Date().toISOString().slice(0, 10),
          };
        });
        setPersons((prev) => [...imported, ...prev]);
        toast.success(`Imported ${imported.length} contacts`);
      };
      reader.readAsText(file);
    };
    input.click();
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={ContactIcon}
        accent={OFFICE.primary}
        title="Contacts"
        description="Manage persons and companies with phones, addresses, tags and notes."
        actions={
          <>
            <Button variant="outline" className="rounded-[4px] border-[#EDEBE9]" onClick={handleCSVImport}>
              <Upload className="h-4 w-4" /> Import
            </Button>
            <Button variant="outline" className="rounded-[4px] border-[#EDEBE9]" onClick={handleCSVExport}>
              <Download className="h-4 w-4" /> Export
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
              className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]"
            >
              <Plus className="h-4 w-4" /> Add Contact
            </Button>
          </>
        }
      />

      {/* Stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={User} label="Persons" value={persons.length} accent={OFFICE.primary} />
        <StatCard icon={Building2} label="Companies" value={companies.length} accent={OFFICE.purple} />
        <StatCard icon={Star} label="Favorites" value={[...persons, ...companies].filter((c) => c.favorite).length} accent={OFFICE.warning} />
        <StatCard icon={Tag} label="Tags" value={allTags.length} accent={OFFICE.teal} />
      </div>

      {/* Segmented toggle + filters */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-[4px] border border-[#EDEBE9] bg-card p-0.5">
          <button
            onClick={() => setView("persons")}
            className={cn(
              "flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-sm font-medium",
              view === "persons"
                ? "bg-[#0078D4] text-white"
                : "text-[#605E5C] hover:text-[#323130]"
            )}
          >
            <User className="h-3.5 w-3.5" /> Persons ({persons.length})
          </button>
          <button
            onClick={() => setView("companies")}
            className={cn(
              "flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-sm font-medium",
              view === "companies"
                ? "bg-[#0078D4] text-white"
                : "text-[#605E5C] hover:text-[#323130]"
            )}
          >
            <Building2 className="h-3.5 w-3.5" /> Companies ({companies.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={`Search ${view}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-[4px] border-[#EDEBE9] pl-8"
            />
          </div>
          <Select value={tagFilter} onValueChange={setTagFilter}>
            <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]">
              <Tag className="mr-1 h-3.5 w-3.5" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tags</SelectItem>
              {allTags.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant={onlyFavorites ? "default" : "outline"}
            size="sm"
            onClick={() => setOnlyFavorites(!onlyFavorites)}
            className="rounded-[4px]"
            style={onlyFavorites ? { backgroundColor: OFFICE.warning, color: "#323130" } : undefined}
          >
            <Star className={cn("h-3.5 w-3.5", onlyFavorites && "fill-current")} />
          </Button>
          {(search || tagFilter !== "all" || onlyFavorites) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setTagFilter("all");
                setOnlyFavorites(false);
              }}
              className="rounded-[4px]"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Bulk actions */}
      {selected.size > 0 ? (
        <div className="mb-3 flex items-center justify-between rounded-[4px] border border-[#0078D4] bg-[#DEECF9] p-2">
          <span className="text-sm font-medium text-[#0078D4]">
            {selected.size} selected
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" className="rounded-[4px]" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
            <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => toast.success("Printing...")}>
              <Printer className="h-3.5 w-3.5" /> Print
            </Button>
            <Button size="sm" className="rounded-[4px] bg-[#A4262C] hover:bg-[#87201F]" onClick={handleBulkDelete}>
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
          </div>
        </div>
      ) : null}

      {/* List */}
      {view === "persons" ? (
        <PersonsTable
          persons={filteredPersons}
          companies={companies}
          selected={selected}
          onToggle={toggleSelect}
          onFavorite={toggleFavorite}
          onEdit={(p) => {
            setEditing(p);
            setDialogOpen(true);
          }}
          onDelete={handleDelete}
          onOpen={setDetail}
        />
      ) : (
        <CompaniesGrid
          companies={filteredCompanies}
          selected={selected}
          onToggle={toggleSelect}
          onFavorite={toggleFavorite}
          onEdit={(c) => {
            setEditing(c);
            setDialogOpen(true);
          }}
          onDelete={handleDelete}
          onOpen={setDetail}
        />
      )}

      <ContactDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        defaultType={view === "persons" ? "person" : "company"}
        companies={companies}
        onSave={handleSave}
      />

      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[480px]">
          {detail ? (
            <ContactDetail contact={detail} companies={companies} persons={persons} onClose={() => setDetail(null)} onToggleFavorite={toggleFavorite} />
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Persons Table
// ────────────────────────────────────────────────────────────────────────────
function PersonsTable({
  persons,
  companies,
  selected,
  onToggle,
  onFavorite,
  onEdit,
  onDelete,
  onOpen,
}: {
  persons: PersonContact[];
  companies: CompanyContact[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onFavorite: (id: string) => void;
  onEdit: (p: PersonContact) => void;
  onDelete: (id: string) => void;
  onOpen: (c: AnyContact) => void;
}) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="w-8 px-3 py-2"></th>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Email</th>
                <th className="px-3 py-2 font-medium">Phone</th>
                <th className="px-3 py-2 font-medium">Job Title</th>
                <th className="px-3 py-2 font-medium">Company</th>
                <th className="px-3 py-2 font-medium">Tags</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {persons.map((p) => {
                const company = companies.find((c) => c.id === p.companyId);
                return (
                  <tr
                    key={p.id}
                    className="cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]"
                    onClick={() => onOpen(p)}
                  >
                    <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selected.has(p.id)}
                        onCheckedChange={() => onToggle(p.id)}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <button onClick={(e) => { e.stopPropagation(); onFavorite(p.id); }}>
                          <Star
                            className={cn(
                              "h-3.5 w-3.5",
                              p.favorite ? "fill-[#FFB900] text-[#FFB900]" : "text-[#605E5C]"
                            )}
                          />
                        </button>
                        <Avatar className="h-8 w-8">
                          <AvatarFallback
                            className="rounded-full text-[10px] font-bold text-white"
                            style={{ backgroundColor: p.avatarColor }}
                          >
                            {p.firstName[0]}
                            {p.lastName[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium" style={{ color: OFFICE.text }}>
                            {p.firstName} {p.lastName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      <a href={`mailto:${p.email}`} className="text-[#0078D4] hover:underline">
                        {p.email}
                      </a>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{p.phones[0]?.number || "—"}</td>
                    <td className="px-3 py-2.5 text-xs">{p.jobTitle || "—"}</td>
                    <td className="px-3 py-2.5 text-xs">
                      {company ? (
                        <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">
                          {company.name}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {p.tags.slice(0, 2).map((t) => (
                          <span
                            key={t}
                            className="rounded-[3px] px-1.5 py-0.5 text-[10px]"
                            style={{
                              backgroundColor: `${TAG_COLORS[t] || "#605E5C"}20`,
                              color: TAG_COLORS[t] || "#605E5C",
                            }}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="text-[#605E5C] hover:text-[#323130]">
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-[4px]">
                          <DropdownMenuItem onClick={() => onOpen(p)}>
                            <User className="mr-2 h-3.5 w-3.5" /> View
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onEdit(p)}>
                            <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onDelete(p.id)} className="text-[#A4262C]">
                            <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
              {persons.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
                    <Filter className="mx-auto mb-2 h-6 w-6" />
                    No persons match your filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Companies Grid
// ────────────────────────────────────────────────────────────────────────────
function CompaniesGrid({
  companies,
  selected,
  onToggle,
  onFavorite,
  onEdit,
  onDelete,
  onOpen,
}: {
  companies: CompanyContact[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onFavorite: (id: string) => void;
  onEdit: (c: CompanyContact) => void;
  onDelete: (id: string) => void;
  onOpen: (c: AnyContact) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {companies.map((c) => (
        <motion.div
          key={c.id}
          layout
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
        >
          <Card
            className="cursor-pointer rounded-[4px] border-[#EDEBE9] hover:border-[#0078D4] hover:shadow-md"
            onClick={() => onOpen(c)}
          >
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={selected.has(c.id)}
                    onCheckedChange={() => onToggle(c.id)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-[4px]"
                    style={{ backgroundColor: c.logoColor }}
                  >
                    <Building2 className="h-5 w-5 text-white" />
                  </span>
                </div>
                <button onClick={(e) => { e.stopPropagation(); onFavorite(c.id); }}>
                  <Star
                    className={cn(
                      "h-4 w-4",
                      c.favorite ? "fill-[#FFB900] text-[#FFB900]" : "text-[#605E5C]"
                    )}
                  />
                </button>
              </div>
              <div className="mt-3 text-base font-semibold" style={{ color: OFFICE.text }}>
                {c.name}
              </div>
              <div className="text-xs text-muted-foreground">{c.industry}</div>
              <div className="mt-2 space-y-1 text-xs">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Mail className="h-3 w-3" /> {c.email}
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Phone className="h-3 w-3" /> {c.phones[0]?.number || "—"}
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="h-3 w-3" /> {c.addresses[0]?.city}, {c.addresses[0]?.country}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {c.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-[3px] px-1.5 py-0.5 text-[10px]"
                    style={{
                      backgroundColor: `${TAG_COLORS[t] || "#605E5C"}20`,
                      color: TAG_COLORS[t] || "#605E5C",
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#EDEBE9] pt-2">
                <div className="text-[10px] text-muted-foreground">
                  {c.employees} employees
                </div>
                <div className="text-xs font-semibold" style={{ color: OFFICE.success }}>
                  ${(c.revenue / 1000000).toFixed(1)}M
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
      {companies.length === 0 ? (
        <div className="col-span-full flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#EDEBE9] p-12 text-center">
          <Building2 className="h-10 w-10 text-[#605E5C]" />
          <h3 className="mt-3 text-base font-semibold" style={{ color: OFFICE.text }}>
            No companies
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Adjust filters or add a new company.
          </p>
        </div>
      ) : null}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Add/Edit Dialog
// ────────────────────────────────────────────────────────────────────────────
function ContactDialog({
  open,
  onOpenChange,
  editing,
  defaultType,
  companies,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: AnyContact | null;
  defaultType: "person" | "company";
  companies: CompanyContact[];
  onSave: (data: AnyContact) => void;
}) {
  const [type, setType] = useState<"person" | "company">(defaultType);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    if (open) {
      if (editing) {
        setType(editing.type);
        setForm(editing);
      } else {
        setType(defaultType);
        setForm({
          type: defaultType,
          phones: [{ label: "Mobile", number: "" }],
          addresses: [{ label: "Home", line1: "", city: "", country: "" }],
          tags: [],
          favorite: false,
          notes: "",
          avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
          logoColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
        });
      }
    }
  }, [open, editing, defaultType]);

  const update = (patch: any) => setForm({ ...form, ...patch });

  const handleSubmit = () => {
    if (type === "person") {
      if (!form.firstName?.trim()) {
        toast.error("First name is required");
        return;
      }
      const data: PersonContact = {
        id: editing?.id || "",
        type: "person",
        firstName: form.firstName,
        lastName: form.lastName || "",
        email: form.email || "",
        phones: form.phones || [],
        jobTitle: form.jobTitle || "",
        companyId: form.companyId || null,
        favorite: form.favorite || false,
        tags: form.tags || [],
        addresses: form.addresses || [],
        website: form.website || "",
        notes: form.notes || "",
        avatarColor: form.avatarColor || AVATAR_COLORS[0],
        createdAt: editing?.createdAt || new Date().toISOString().slice(0, 10),
      };
      onSave(data);
    } else {
      if (!form.name?.trim()) {
        toast.error("Company name is required");
        return;
      }
      const data: CompanyContact = {
        id: editing?.id || "",
        type: "company",
        name: form.name,
        email: form.email || "",
        phones: form.phones || [],
        industry: form.industry || "",
        employees: Number(form.employees) || 0,
        revenue: Number(form.revenue) || 0,
        favorite: form.favorite || false,
        tags: form.tags || [],
        addresses: form.addresses || [],
        website: form.website || "",
        notes: form.notes || "",
        logoColor: form.logoColor || AVATAR_COLORS[0],
        createdAt: editing?.createdAt || new Date().toISOString().slice(0, 10),
      };
      onSave(data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[4px] sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit" : "Add"} {type === "person" ? "Person" : "Company"}
          </DialogTitle>
          <DialogDescription>
            {editing ? "Update contact information." : "Create a new contact."}
          </DialogDescription>
        </DialogHeader>

        {!editing ? (
          <div className="flex rounded-[4px] border border-[#EDEBE9] p-0.5">
            <button
              onClick={() => { setType("person"); update({ type: "person" }); }}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-[3px] py-1.5 text-sm font-medium",
                type === "person" ? "bg-[#0078D4] text-white" : "text-[#605E5C]"
              )}
            >
              <User className="h-3.5 w-3.5" /> Person
            </button>
            <button
              onClick={() => { setType("company"); update({ type: "company" }); }}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-[3px] py-1.5 text-sm font-medium",
                type === "company" ? "bg-[#0078D4] text-white" : "text-[#605E5C]"
              )}
            >
              <Building2 className="h-3.5 w-3.5" /> Company
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          {type === "person" ? (
            <>
              <div>
                <Label className="text-xs">First Name *</Label>
                <Input value={form.firstName || ""} onChange={(e) => update({ firstName: e.target.value })} className="rounded-[4px]" />
              </div>
              <div>
                <Label className="text-xs">Last Name</Label>
                <Input value={form.lastName || ""} onChange={(e) => update({ lastName: e.target.value })} className="rounded-[4px]" />
              </div>
              <div>
                <Label className="text-xs">Email</Label>
                <Input type="email" value={form.email || ""} onChange={(e) => update({ email: e.target.value })} className="rounded-[4px]" />
              </div>
              <div>
                <Label className="text-xs">Job Title</Label>
                <Input value={form.jobTitle || ""} onChange={(e) => update({ jobTitle: e.target.value })} className="rounded-[4px]" />
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Company</Label>
                <Select value={form.companyId || "none"} onValueChange={(v) => update({ companyId: v === "none" ? null : v })}>
                  <SelectTrigger className="rounded-[4px]">
                    <SelectValue placeholder="Select company" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— No company —</SelectItem>
                    {companies.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          ) : (
            <>
              <div className="col-span-2">
                <Label className="text-xs">Company Name *</Label>
                <Input value={form.name || ""} onChange={(e) => update({ name: e.target.value })} className="rounded-[4px]" />
              </div>
              <div>
                <Label className="text-xs">Email</Label>
                <Input type="email" value={form.email || ""} onChange={(e) => update({ email: e.target.value })} className="rounded-[4px]" />
              </div>
              <div>
                <Label className="text-xs">Industry</Label>
                <Input value={form.industry || ""} onChange={(e) => update({ industry: e.target.value })} className="rounded-[4px]" />
              </div>
              <div>
                <Label className="text-xs">Employees</Label>
                <Input type="number" value={form.employees || 0} onChange={(e) => update({ employees: e.target.value })} className="rounded-[4px]" />
              </div>
              <div>
                <Label className="text-xs">Revenue ($)</Label>
                <Input type="number" value={form.revenue || 0} onChange={(e) => update({ revenue: e.target.value })} className="rounded-[4px]" />
              </div>
            </>
          )}

          <div className="col-span-2">
            <Label className="text-xs">Phones</Label>
            <div className="space-y-2">
              {(form.phones || []).map((p: PhoneEntry, i: number) => (
                <div key={i} className="flex gap-2">
                  <Input
                    placeholder="Label"
                    value={p.label}
                    onChange={(e) => {
                      const next = [...form.phones];
                      next[i] = { ...p, label: e.target.value };
                      update({ phones: next });
                    }}
                    className="rounded-[4px]"
                  />
                  <Input
                    placeholder="+1 555 0100"
                    value={p.number}
                    onChange={(e) => {
                      const next = [...form.phones];
                      next[i] = { ...p, number: e.target.value };
                      update({ phones: next });
                    }}
                    className="flex-1 rounded-[4px]"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => update({ phones: form.phones.filter((_: any, idx: number) => idx !== i) })}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-[4px]"
                onClick={() => update({ phones: [...(form.phones || []), { label: "Other", number: "" }] })}
              >
                <Plus className="h-3 w-3" /> Add phone
              </Button>
            </div>
          </div>

          <div className="col-span-2">
            <Label className="text-xs">Tags (comma-separated)</Label>
            <Input
              value={(form.tags || []).join(", ")}
              onChange={(e) =>
                update({
                  tags: e.target.value.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
                })
              }
              placeholder="vip, customer, partner"
              className="rounded-[4px]"
            />
          </div>

          <div className="col-span-2">
            <Label className="text-xs">Address</Label>
            <Input
              placeholder="Street"
              value={form.addresses?.[0]?.line1 || ""}
              onChange={(e) => {
                const next = [...(form.addresses || [])];
                next[0] = { ...next[0], label: "Main", line1: e.target.value };
                update({ addresses: next });
              }}
              className="rounded-[4px]"
            />
            <div className="mt-1 flex gap-2">
              <Input
                placeholder="City"
                value={form.addresses?.[0]?.city || ""}
                onChange={(e) => {
                  const next = [...(form.addresses || [])];
                  next[0] = { ...next[0], city: e.target.value };
                  update({ addresses: next });
                }}
                className="rounded-[4px]"
              />
              <Input
                placeholder="Country"
                value={form.addresses?.[0]?.country || ""}
                onChange={(e) => {
                  const next = [...(form.addresses || [])];
                  next[0] = { ...next[0], country: e.target.value };
                  update({ addresses: next });
                }}
                className="rounded-[4px]"
              />
            </div>
          </div>

          <div className="col-span-2">
            <Label className="text-xs">Website</Label>
            <Input value={form.website || ""} onChange={(e) => update({ website: e.target.value })} placeholder="https://" className="rounded-[4px]" />
          </div>

          <div className="col-span-2">
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes || ""} onChange={(e) => update({ notes: e.target.value })} rows={2} className="rounded-[4px]" />
          </div>

          <div className="col-span-2 flex items-center gap-2">
            <Checkbox
              id="favorite"
              checked={form.favorite || false}
              onCheckedChange={(v) => update({ favorite: v })}
            />
            <Label htmlFor="favorite" className="text-sm">Mark as favorite</Label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">
            Cancel
          </Button>
          <Button onClick={handleSubmit} className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]">
            {editing ? "Save Changes" : "Add Contact"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Contact Detail
// ────────────────────────────────────────────────────────────────────────────
function ContactDetail({
  contact,
  companies,
  persons,
  onClose,
  onToggleFavorite,
}: {
  contact: AnyContact;
  companies: CompanyContact[];
  persons: PersonContact[];
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
}) {
  const isPerson = contact.type === "person";
  const company = isPerson ? companies.find((c) => c.id === (contact as PersonContact).companyId) : null;
  const linkedPersons = !isPerson ? persons.filter((p) => p.companyId === contact.id) : [];

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {isPerson ? (
            <Avatar className="h-14 w-14">
              <AvatarFallback
                className="rounded-full text-lg font-bold text-white"
                style={{ backgroundColor: (contact as PersonContact).avatarColor }}
              >
                {(contact as PersonContact).firstName[0]}
                {(contact as PersonContact).lastName[0]}
              </AvatarFallback>
            </Avatar>
          ) : (
            <span
              className="flex h-14 w-14 items-center justify-center rounded-[4px]"
              style={{ backgroundColor: (contact as CompanyContact).logoColor }}
            >
              <Building2 className="h-7 w-7 text-white" />
            </span>
          )}
          <div>
            <h2 className="text-lg font-bold" style={{ color: OFFICE.text }}>
              {isPerson
                ? `${(contact as PersonContact).firstName} ${(contact as PersonContact).lastName}`
                : (contact as CompanyContact).name}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isPerson
                ? (contact as PersonContact).jobTitle
                : (contact as CompanyContact).industry}
            </p>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 rounded-[4px]"
          onClick={() => toast.success(`Email to ${contact.email}`)}
        >
          <Mail className="h-3.5 w-3.5" /> Email
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 rounded-[4px]"
          onClick={() => toast.success("Call started")}
        >
          <Phone className="h-3.5 w-3.5" /> Call
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="rounded-[4px]"
          onClick={() => onToggleFavorite(contact.id)}
        >
          <Star className={cn("h-3.5 w-3.5", contact.favorite && "fill-[#FFB900] text-[#FFB900]")} />
        </Button>
      </div>

      {contact.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {contact.tags.map((t) => (
            <span
              key={t}
              className="rounded-[3px] px-1.5 py-0.5 text-[10px]"
              style={{
                backgroundColor: `${TAG_COLORS[t] || "#605E5C"}20`,
                color: TAG_COLORS[t] || "#605E5C",
              }}
            >
              {t}
            </span>
          ))}
        </div>
      ) : null}

      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Contact Info
        </div>
        <div className="space-y-1.5 rounded-[4px] border border-[#EDEBE9] p-3 text-sm">
          <div className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 text-[#0078D4]" />
            <a href={`mailto:${contact.email}`} className="text-[#0078D4] hover:underline">
              {contact.email}
            </a>
          </div>
          {contact.phones.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#107C10]" />
              <span style={{ color: OFFICE.text }}>{p.number}</span>
              <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">
                {p.label}
              </Badge>
            </div>
          ))}
          {contact.website ? (
            <div className="flex items-center gap-2">
              <Globe className="h-3.5 w-3.5 text-[#5C2D91]" />
              <a href={contact.website} target="_blank" rel="noopener noreferrer" className="text-[#0078D4] hover:underline">
                {contact.website}
              </a>
            </div>
          ) : null}
        </div>
      </div>

      {contact.addresses.length > 0 ? (
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Addresses
          </div>
          <div className="space-y-2">
            {contact.addresses.map((a, i) => (
              <div key={i} className="rounded-[4px] border border-[#EDEBE9] p-3 text-sm">
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#D83B01]" />
                  <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">
                    {a.label}
                  </Badge>
                </div>
                <div className="mt-1" style={{ color: OFFICE.text }}>
                  {a.line1}
                  <br />
                  {a.city}{a.city && a.country ? ", " : ""}{a.country}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {isPerson && company ? (
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Company</div>
          <div className="flex items-center gap-2 rounded-[4px] border border-[#EDEBE9] p-3">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-[4px]"
              style={{ backgroundColor: company.logoColor }}
            >
              <Building2 className="h-4 w-4 text-white" />
            </span>
            <div>
              <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{company.name}</div>
              <div className="text-xs text-muted-foreground">{company.industry}</div>
            </div>
          </div>
        </div>
      ) : null}

      {!isPerson && linkedPersons.length > 0 ? (
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            People ({linkedPersons.length})
          </div>
          <div className="space-y-1.5">
            {linkedPersons.map((p) => (
              <div key={p.id} className="flex items-center gap-2 rounded-[4px] border border-[#EDEBE9] p-2">
                <Avatar className="h-7 w-7">
                  <AvatarFallback
                    className="rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: p.avatarColor }}
                  >
                    {p.firstName[0]}{p.lastName[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-sm font-medium" style={{ color: OFFICE.text }}>
                    {p.firstName} {p.lastName}
                  </div>
                  <div className="text-xs text-muted-foreground">{p.jobTitle}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {contact.notes ? (
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notes</div>
          <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-sm" style={{ color: OFFICE.text }}>
            {contact.notes}
          </div>
        </div>
      ) : null}
    </div>
  );
}
