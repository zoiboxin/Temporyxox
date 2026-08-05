"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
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
import {
  FileInput,
  Plus,
  Search,
  MoreHorizontal,
  Trash2,
  Pencil,
  Eye,
  Copy,
  FileText,
  Type,
  Mail,
  Phone,
  ListChecks,
  Circle,
  Calendar,
  Upload,
  Star,
  Layout,
  Settings2,
  GripVertical,
  Trash,
  ChevronUp,
  ChevronDown,
  Send,
  Inbox,
  BarChart3,
  ClipboardList,
  X,
  Download,
  FormInput,
} from "lucide-react";
import { ModuleHeader, StatCard, OFFICE, EmptyState } from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";

type FieldType =
  | "text"
  | "email"
  | "phone"
  | "textarea"
  | "number"
  | "select"
  | "radio"
  | "checkbox"
  | "date"
  | "file"
  | "rating"
  | "section";

interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
  helpText?: string;
  width: "full" | "half";
}

interface FormBuilder {
  id: string;
  title: string;
  description: string;
  fields: FormField[];
  status: "draft" | "published" | "closed";
  submissionsCount: number;
  createdAt: string;
  updatedAt: string;
  starred: boolean;
}

interface Submission {
  id: string;
  formId: string;
  submittedAt: string;
  submitter: string;
  data: Record<string, any>;
}

const FIELD_META: Record<FieldType, { icon: any; label: string; color: string }> = {
  text: { icon: Type, label: "Short Text", color: "#0078D4" },
  email: { icon: Mail, label: "Email", color: "#107C10" },
  phone: { icon: Phone, label: "Phone", color: "#008575" },
  textarea: { icon: FileText, label: "Long Text", color: "#5C2D91" },
  number: { icon: FileInput, label: "Number", color: "#D83B01" },
  select: { icon: ListChecks, label: "Dropdown", color: "#0078D4" },
  radio: { icon: Circle, label: "Radio", color: "#5C2D91" },
  checkbox: { icon: ListChecks, label: "Checkboxes", color: "#107C10" },
  date: { icon: Calendar, label: "Date", color: "#FFB900" },
  file: { icon: Upload, label: "File Upload", color: "#605E5C" },
  rating: { icon: Star, label: "Rating", color: "#FFB900" },
  section: { icon: Layout, label: "Section", color: "#6264A7" },
};

const PALETTE_FIELDS: FieldType[] = [
  "text",
  "email",
  "phone",
  "textarea",
  "number",
  "select",
  "radio",
  "checkbox",
  "date",
  "file",
  "rating",
  "section",
];

const mockForms: FormBuilder[] = [
  {
    id: "f1",
    title: "Customer Feedback Survey",
    description: "Collect feedback after customer support interactions.",
    fields: [
      { id: "fld1", type: "text", label: "Full Name", required: true, width: "half" },
      { id: "fld2", type: "email", label: "Email", required: true, width: "half" },
      { id: "fld3", type: "rating", label: "How would you rate our service?", required: true, width: "full" },
      { id: "fld4", type: "textarea", label: "What can we improve?", required: false, width: "full" },
    ],
    status: "published",
    submissionsCount: 142,
    createdAt: "2025-11-01",
    updatedAt: "2025-12-08",
    starred: true,
  },
  {
    id: "f2",
    title: "Job Application Form",
    description: "General application form for open positions.",
    fields: [
      { id: "fld5", type: "text", label: "Full Name", required: true, width: "half" },
      { id: "fld6", type: "email", label: "Email", required: true, width: "half" },
      { id: "fld7", type: "phone", label: "Phone", required: true, width: "half" },
      { id: "fld8", type: "select", label: "Position", required: true, options: ["Engineer", "Designer", "Sales", "Other"], width: "half" },
      { id: "fld9", type: "file", label: "Resume / CV", required: true, width: "full" },
      { id: "fld10", type: "textarea", label: "Cover Letter", required: false, width: "full" },
    ],
    status: "published",
    submissionsCount: 89,
    createdAt: "2025-10-15",
    updatedAt: "2025-12-05",
    starred: false,
  },
  {
    id: "f3",
    title: "Event Registration",
    description: "Sign up for our annual customer summit.",
    fields: [
      { id: "fld11", type: "text", label: "Attendee Name", required: true, width: "half" },
      { id: "fld12", type: "email", label: "Email", required: true, width: "half" },
      { id: "fld13", type: "number", label: "Number of Guests", required: true, width: "half" },
      { id: "fld14", type: "checkbox", label: "Dietary Restrictions", options: ["Vegetarian", "Vegan", "Halal", "Gluten-free"], width: "full", required: false },
    ],
    status: "draft",
    submissionsCount: 0,
    createdAt: "2025-12-01",
    updatedAt: "2025-12-07",
    starred: false,
  },
  {
    id: "f4",
    title: "Bug Report",
    description: "Internal bug report form for engineering team.",
    fields: [
      { id: "fld15", type: "text", label: "Bug Title", required: true, width: "full" },
      { id: "fld16", type: "select", label: "Severity", required: true, options: ["Low", "Medium", "High", "Critical"], width: "half" },
      { id: "fld17", type: "textarea", label: "Steps to Reproduce", required: true, width: "full" },
      { id: "fld18", type: "file", label: "Screenshot", required: false, width: "full" },
    ],
    status: "published",
    submissionsCount: 234,
    createdAt: "2025-09-20",
    updatedAt: "2025-12-09",
    starred: true,
  },
];

const mockSubmissions: Submission[] = [
  { id: "s1", formId: "f1", submittedAt: "2025-12-09T10:00:00Z", submitter: "Aisha K.", data: { "Full Name": "Aisha Khan", "Email": "aisha@example.com", "How would you rate our service?": "5" } },
  { id: "s2", formId: "f1", submittedAt: "2025-12-08T14:30:00Z", submitter: "Bilal R.", data: { "Full Name": "Bilal Rahman", "Email": "bilal@example.com", "How would you rate our service?": "4" } },
  { id: "s3", formId: "f1", submittedAt: "2025-12-08T09:15:00Z", submitter: "Chen W.", data: { "Full Name": "Chen Wei", "Email": "chen@example.com", "How would you rate our service?": "5" } },
  { id: "s4", formId: "f2", submittedAt: "2025-12-07T16:45:00Z", submitter: "Diego S.", data: { "Full Name": "Diego Santos", "Email": "diego@example.com", "Position": "Engineer" } },
  { id: "s5", formId: "f4", submittedAt: "2025-12-07T11:20:00Z", submitter: "Eva M.", data: { "Bug Title": "Login redirect fails", "Severity": "High" } },
];

const STATUS_META: Record<string, { bg: string; text: string }> = {
  draft: { bg: "#EDEBE9", text: "#605E5C" },
  published: { bg: "#DFF6DD", text: "#107C10" },
  closed: { bg: "#FDE7E9", text: "#A4262C" },
};

type View = "list" | "builder" | "preview" | "submissions" | "analytics";

export function FormsModule() {
  const [forms, setForms] = useState<FormBuilder[]>(mockForms);
  const [submissions] = useState<Submission[]>(mockSubmissions);
  const [view, setView] = useState<View>("list");
  const [selectedForm, setSelectedForm] = useState<FormBuilder | null>(null);
  const [search, setSearch] = useState("");

  // Toolbar primary action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "forms") {
        const newForm: FormBuilder = {
          id: `f${Date.now()}`,
          title: "Untitled Form",
          description: "",
          fields: [],
          status: "draft",
          submissionsCount: 0,
          createdAt: new Date().toISOString().slice(0, 10),
          updatedAt: new Date().toISOString().slice(0, 10),
          starred: false,
        };
        setForms((prev) => [newForm, ...prev]);
        setSelectedForm(newForm);
        setView("builder");
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const filtered = useMemo(() => {
    return forms.filter((f) =>
      f.title.toLowerCase().includes(search.toLowerCase()) ||
      f.description.toLowerCase().includes(search.toLowerCase())
    );
  }, [forms, search]);

  const handleDelete = (id: string) => {
    setForms((prev) => prev.filter((f) => f.id !== id));
    if (selectedForm?.id === id) {
      setSelectedForm(null);
      setView("list");
    }
    toast.success("Form deleted");
  };

  const handleDuplicate = (f: FormBuilder) => {
    const copy: FormBuilder = {
      ...f,
      id: `f${Date.now()}`,
      title: `${f.title} (Copy)`,
      submissionsCount: 0,
      createdAt: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString().slice(0, 10),
      starred: false,
    };
    setForms((prev) => [copy, ...prev]);
    toast.success("Form duplicated");
  };

  const toggleStar = (id: string) => {
    setForms((prev) => prev.map((f) => (f.id === id ? { ...f, starred: !f.starred } : f)));
  };

  const updateForm = (id: string, patch: Partial<FormBuilder>) => {
    setForms((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...patch, updatedAt: new Date().toISOString().slice(0, 10) } : f))
    );
    if (selectedForm?.id === id) {
      setSelectedForm((prev) => (prev ? { ...prev, ...patch } : prev));
    }
  };

  // ── List View ──
  if (view === "list") {
    return (
      <div className="p-4 sm:p-6">
        <ModuleHeader
          icon={FileInput}
          accent={OFFICE.purple}
          title="Forms"
          description="Build custom forms, collect submissions and analyze responses."
          actions={
            <Button
              onClick={() => {
                const newForm: FormBuilder = {
                  id: `f${Date.now()}`,
                  title: "Untitled Form",
                  description: "",
                  fields: [],
                  status: "draft",
                  submissionsCount: 0,
                  createdAt: new Date().toISOString().slice(0, 10),
                  updatedAt: new Date().toISOString().slice(0, 10),
                  starred: false,
                };
                setForms((prev) => [newForm, ...prev]);
                setSelectedForm(newForm);
                setView("builder");
              }}
              className="rounded-[4px] bg-[#5C2D91] hover:bg-[#4A245F]"
            >
              <Plus className="h-4 w-4" /> New Form
            </Button>
          }
        />

        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={FileInput} label="Total Forms" value={forms.length} accent={OFFICE.purple} />
          <StatCard icon={Send} label="Published" value={forms.filter((f) => f.status === "published").length} accent={OFFICE.success} />
          <StatCard icon={Inbox} label="Submissions" value={submissions.length} accent={OFFICE.primary} />
          <StatCard icon={Star} label="Starred" value={forms.filter((f) => f.starred).length} accent={OFFICE.warning} />
        </div>

        <div className="mb-4 flex items-center gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search forms..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-[4px] border-[#EDEBE9] pl-8"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={FileInput}
            title="No forms yet"
            description="Create your first form to start collecting responses."
            action={
              <Button
                onClick={() => {
                  const newForm: FormBuilder = {
                    id: `f${Date.now()}`,
                    title: "Untitled Form",
                    description: "",
                    fields: [],
                    status: "draft",
                    submissionsCount: 0,
                    createdAt: new Date().toISOString().slice(0, 10),
                    updatedAt: new Date().toISOString().slice(0, 10),
                    starred: false,
                  };
                  setForms((prev) => [newForm, ...prev]);
                  setSelectedForm(newForm);
                  setView("builder");
                }}
                className="rounded-[4px] bg-[#5C2D91] hover:bg-[#4A245F]"
              >
                <Plus className="h-4 w-4" /> Create Form
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((f) => (
              <motion.div
                key={f.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
              >
                <Card
                  className="group cursor-pointer rounded-[4px] border-[#EDEBE9] hover:border-[#5C2D91] hover:shadow-md"
                  onClick={() => {
                    setSelectedForm(f);
                    setView("builder");
                  }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${OFFICE.purple}15` }}>
                        <FileInput className="h-5 w-5" style={{ color: OFFICE.purple }} />
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleStar(f.id);
                          }}
                        >
                          <Star
                            className={cn(
                              "h-4 w-4",
                              f.starred ? "fill-[#FFB900] text-[#FFB900]" : "text-[#605E5C]"
                            )}
                          />
                        </button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button onClick={(e) => e.stopPropagation()} className="text-[#605E5C] hover:text-[#323130]">
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="rounded-[4px]">
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setSelectedForm(f); setView("builder"); }}>
                              <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setSelectedForm(f); setView("preview"); }}>
                              <Eye className="mr-2 h-3.5 w-3.5" /> Preview
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setSelectedForm(f); setView("submissions"); }}>
                              <Inbox className="mr-2 h-3.5 w-3.5" /> Submissions ({f.submissionsCount})
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setSelectedForm(f); setView("analytics"); }}>
                              <BarChart3 className="mr-2 h-3.5 w-3.5" /> Analytics
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleDuplicate(f); }}>
                              <Copy className="mr-2 h-3.5 w-3.5" /> Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleDelete(f.id); }} className="text-[#A4262C]">
                              <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                    <div className="mt-3 text-base font-semibold" style={{ color: OFFICE.text }}>
                      {f.title}
                    </div>
                    <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {f.description || "No description"}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#EDEBE9] pt-2">
                      <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: STATUS_META[f.status].bg, color: STATUS_META[f.status].text }}>
                        {f.status}
                      </Badge>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{f.fields.length} fields</span>
                        <span>{f.submissionsCount} submissions</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── Builder / Preview / Submissions / Analytics ──
  if (!selectedForm) {
    setView("list");
    return null;
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setView("list");
              setSelectedForm(null);
            }}
            className="rounded-[4px]"
          >
            <ChevronDown className="h-4 w-4 rotate-90" /> Back
          </Button>
          <h1 className="text-lg font-bold" style={{ color: OFFICE.text }}>
            {selectedForm.title}
          </h1>
          <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: STATUS_META[selectedForm.status].bg, color: STATUS_META[selectedForm.status].text }}>
            {selectedForm.status}
          </Badge>
        </div>
        <div className="flex items-center gap-1 rounded-[4px] border border-[#EDEBE9] p-0.5">
          {(["builder", "preview", "submissions", "analytics"] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-[3px] px-2.5 py-1 text-xs font-medium capitalize",
                view === v ? "bg-[#5C2D91] text-white" : "text-[#605E5C]"
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "builder" && (
        <FormBuilderView form={selectedForm} onChange={(patch) => updateForm(selectedForm.id, patch)} />
      )}
      {view === "preview" && <FormPreview form={selectedForm} />}
      {view === "submissions" && (
        <FormSubmissions form={selectedForm} submissions={submissions.filter((s) => s.formId === selectedForm.id)} />
      )}
      {view === "analytics" && <FormAnalytics form={selectedForm} submissions={submissions.filter((s) => s.formId === selectedForm.id)} />}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Form Builder — 3 panel layout
// ────────────────────────────────────────────────────────────────────────────
function FormBuilderView({
  form,
  onChange,
}: {
  form: FormBuilder;
  onChange: (patch: Partial<FormBuilder>) => void;
}) {
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);

  const addField = (type: FieldType) => {
    const newField: FormField = {
      id: `fld${Date.now()}`,
      type,
      label: FIELD_META[type].label,
      required: false,
      width: "full",
      options: ["select", "radio", "checkbox"].includes(type) ? ["Option 1", "Option 2"] : undefined,
    };
    onChange({ fields: [...form.fields, newField] });
    setSelectedFieldId(newField.id);
  };

  const updateField = (id: string, patch: Partial<FormField>) => {
    onChange({
      fields: form.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const removeField = (id: string) => {
    onChange({ fields: form.fields.filter((f) => f.id !== id) });
    if (selectedFieldId === id) setSelectedFieldId(null);
  };

  const moveField = (id: string, dir: "up" | "down") => {
    const idx = form.fields.findIndex((f) => f.id === id);
    if (idx < 0) return;
    const newIdx = dir === "up" ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= form.fields.length) return;
    const next = [...form.fields];
    [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
    onChange({ fields: next });
  };

  const selectedField = form.fields.find((f) => f.id === selectedFieldId);

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[220px_1fr_280px]">
      {/* Field palette */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide" style={{ color: OFFICE.muted }}>
            Field Types
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 p-3">
          {PALETTE_FIELDS.map((t) => {
            const meta = FIELD_META[t];
            const Icon = meta.icon;
            return (
              <button
                key={t}
                onClick={() => addField(t)}
                className="flex flex-col items-center gap-1 rounded-[4px] border border-[#EDEBE9] p-2 hover:border-[#5C2D91] hover:bg-[#FAF9F8]"
              >
                <Icon className="h-4 w-4" style={{ color: meta.color }} />
                <span className="text-[10px] font-medium" style={{ color: OFFICE.text }}>{meta.label}</span>
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Canvas */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3">
          <div className="space-y-2">
            <Input
              value={form.title}
              onChange={(e) => onChange({ title: e.target.value })}
              className="rounded-[4px] border-none px-0 text-lg font-bold shadow-none focus-visible:ring-0"
              style={{ color: OFFICE.text }}
            />
            <Input
              value={form.description}
              onChange={(e) => onChange({ description: e.target.value })}
              placeholder="Form description"
              className="rounded-[4px] border-none px-0 text-sm text-muted-foreground shadow-none focus-visible:ring-0"
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-2 p-3">
          <AnimatePresence>
            {form.fields.map((f, idx) => {
              const meta = FIELD_META[f.type];
              const Icon = meta.icon;
              const isSel = selectedFieldId === f.id;
              return (
                <motion.div
                  key={f.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.15 }}
                  className={cn(
                    "group relative rounded-[4px] border bg-card p-3 transition-colors",
                    isSel ? "border-[#5C2D91]" : "border-[#EDEBE9] hover:border-[#605E5C]"
                  )}
                  onClick={() => setSelectedFieldId(f.id)}
                >
                  <div className="mb-2 flex items-center gap-2">
                    <GripVertical className="h-3.5 w-3.5 cursor-grab text-[#605E5C]" />
                    <Icon className="h-3.5 w-3.5" style={{ color: meta.color }} />
                    <span className="text-xs font-medium text-muted-foreground">{meta.label}</span>
                    {f.required ? (
                      <Badge variant="secondary" className="rounded-[3px] bg-[#FDE7E9] text-[10px] text-[#A4262C]">
                        Required
                      </Badge>
                    ) : null}
                    <div className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        onClick={(e) => { e.stopPropagation(); moveField(f.id, "up"); }}
                        disabled={idx === 0}
                        className="rounded p-0.5 text-[#605E5C] disabled:opacity-30"
                      >
                        <ChevronUp className="h-3 w-3" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); moveField(f.id, "down"); }}
                        disabled={idx === form.fields.length - 1}
                        className="rounded p-0.5 text-[#605E5C] disabled:opacity-30"
                      >
                        <ChevronDown className="h-3 w-3" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); removeField(f.id); }}
                        className="rounded p-0.5 text-[#A4262C]"
                      >
                        <Trash className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className={cn("grid gap-2", f.width === "half" ? "grid-cols-2" : "grid-cols-1")}>
                    <FieldPreview field={f} />
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {form.fields.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#EDEBE9] p-12 text-center">
              <FormInput className="h-8 w-8 text-[#605E5C]" />
              <p className="mt-2 text-sm font-medium" style={{ color: OFFICE.text }}>
                No fields yet
              </p>
              <p className="text-xs text-muted-foreground">
                Click a field type on the left to add it.
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Properties */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide" style={{ color: OFFICE.muted }}>
            <Settings2 className="h-3.5 w-3.5" /> Properties
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3">
          {selectedField ? (
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Label</Label>
                <Input
                  value={selectedField.label}
                  onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
                  className="rounded-[4px]"
                />
              </div>
              <div>
                <Label className="text-xs">Placeholder</Label>
                <Input
                  value={selectedField.placeholder || ""}
                  onChange={(e) => updateField(selectedField.id, { placeholder: e.target.value })}
                  className="rounded-[4px]"
                />
              </div>
              <div>
                <Label className="text-xs">Help Text</Label>
                <Input
                  value={selectedField.helpText || ""}
                  onChange={(e) => updateField(selectedField.id, { helpText: e.target.value })}
                  className="rounded-[4px]"
                />
              </div>
              <div>
                <Label className="text-xs">Width</Label>
                <Select
                  value={selectedField.width}
                  onValueChange={(v: any) => updateField(selectedField.id, { width: v })}
                >
                  <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">Full width</SelectItem>
                    <SelectItem value="half">Half width</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {["select", "radio", "checkbox"].includes(selectedField.type) ? (
                <div>
                  <Label className="text-xs">Options (one per line)</Label>
                  <Textarea
                    value={(selectedField.options || []).join("\n")}
                    onChange={(e) =>
                      updateField(selectedField.id, {
                        options: e.target.value.split("\n").filter(Boolean),
                      })
                    }
                    rows={4}
                    className="rounded-[4px]"
                  />
                </div>
              ) : null}
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedField.required}
                  onChange={(e) => updateField(selectedField.id, { required: e.target.checked })}
                  className="h-4 w-4 rounded"
                />
                Required
              </label>
            </div>
          ) : (
            <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-4 text-center text-xs text-muted-foreground">
              Select a field to edit its properties.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Field Preview (in builder canvas)
// ────────────────────────────────────────────────────────────────────────────
function FieldPreview({ field }: { field: FormField }) {
  if (field.type === "section") {
    return (
      <div className="col-span-full border-t-2 border-[#EDEBE9] pt-2">
        <div className="text-sm font-semibold" style={{ color: OFFICE.text }}>{field.label}</div>
      </div>
    );
  }
  return (
    <div className="col-span-full">
      <Label className="text-xs">
        {field.label}
        {field.required ? <span className="text-[#A4262C]"> *</span> : null}
      </Label>
      {field.helpText ? <p className="text-[10px] text-muted-foreground">{field.helpText}</p> : null}
      <div className="mt-1">
        <FieldInput field={field} disabled />
      </div>
    </div>
  );
}

function FieldInput({ field, disabled, value, onChange }: { field: FormField; disabled?: boolean; value?: any; onChange?: (v: any) => void }) {
  const common = { disabled, value: value || "", onChange: onChange ? (e: any) => onChange(e.target?.value ?? e) : undefined };
  switch (field.type) {
    case "text":
    case "email":
    case "phone":
      return <Input type={field.type === "email" ? "email" : field.type === "phone" ? "tel" : "text"} placeholder={field.placeholder} className="rounded-[4px]" {...common} />;
    case "number":
      return <Input type="number" placeholder={field.placeholder} className="rounded-[4px]" {...common} />;
    case "textarea":
      return <Textarea placeholder={field.placeholder} rows={3} className="rounded-[4px]" {...common} />;
    case "date":
      return <Input type="date" className="rounded-[4px]" {...common} />;
    case "select":
      return (
        <Select disabled={disabled} value={value} onValueChange={onChange}>
          <SelectTrigger className="rounded-[4px]"><SelectValue placeholder="Select..." /></SelectTrigger>
          <SelectContent>
            {(field.options || []).map((o) => (<SelectItem key={o} value={o}>{o}</SelectItem>))}
          </SelectContent>
        </Select>
      );
    case "radio":
      return (
        <div className="space-y-1">
          {(field.options || []).map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input type="radio" name={field.id} disabled={disabled} checked={value === o} onChange={() => onChange?.(o)} className="h-3.5 w-3.5" />
              {o}
            </label>
          ))}
        </div>
      );
    case "checkbox":
      return (
        <div className="space-y-1">
          {(field.options || []).map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input type="checkbox" disabled={disabled} className="h-3.5 w-3.5" />
              {o}
            </label>
          ))}
        </div>
      );
    case "file":
      return (
        <div className="flex items-center justify-center rounded-[4px] border border-dashed border-[#EDEBE9] p-4 text-xs text-muted-foreground">
          <Upload className="mr-2 h-3.5 w-3.5" /> Click to upload
        </div>
      );
    case "rating":
      return (
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} className={cn("h-5 w-5", n <= (value || 0) ? "fill-[#FFB900] text-[#FFB900]" : "text-[#EDEBE9]")} />
          ))}
        </div>
      );
    default:
      return <Input className="rounded-[4px]" {...common} />;
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Form Preview
// ────────────────────────────────────────────────────────────────────────────
function FormPreview({ form }: { form: FormBuilder }) {
  const [values, setValues] = useState<Record<string, any>>({});
  return (
    <Card className="mx-auto max-w-2xl rounded-[4px] border-[#EDEBE9]">
      <CardHeader className="border-b border-[#EDEBE9] p-4">
        <CardTitle className="text-xl" style={{ color: OFFICE.text }}>{form.title}</CardTitle>
        <p className="text-sm text-muted-foreground">{form.description}</p>
      </CardHeader>
      <CardContent className="space-y-3 p-4">
        {form.fields.map((f) => (
          <div key={f.id} className={cn(f.width === "half" ? "grid grid-cols-2 gap-3" : "")}>
            <div>
              <Label className="text-sm font-medium">
                {f.label}
                {f.required ? <span className="text-[#A4262C]"> *</span> : null}
              </Label>
              {f.helpText ? <p className="text-xs text-muted-foreground">{f.helpText}</p> : null}
              <div className="mt-1">
                <FieldInput field={f} value={values[f.id]} onChange={(v) => setValues({ ...values, [f.id]: v })} />
              </div>
            </div>
          </div>
        ))}
        <Button className="rounded-[4px] bg-[#5C2D91] hover:bg-[#4A245F]" onClick={() => toast.success("Preview submitted")}>
          <Send className="h-4 w-4" /> Submit
        </Button>
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Submissions
// ────────────────────────────────────────────────────────────────────────────
function FormSubmissions({ form, submissions }: { form: FormBuilder; submissions: Submission[] }) {
  const [selected, setSelected] = useState<Submission | null>(null);
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_360px]">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="flex flex-row items-center justify-between p-3">
          <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
            Submissions ({submissions.length})
          </CardTitle>
          <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => toast.success("Export started")}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {submissions.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <Inbox className="h-10 w-10 text-[#605E5C]" />
              <p className="mt-2 text-sm font-medium" style={{ color: OFFICE.text }}>No submissions yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Submitter</th>
                    <th className="px-3 py-2 font-medium">Submitted</th>
                    <th className="px-3 py-2 font-medium">Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => (
                    <tr
                      key={s.id}
                      className={cn(
                        "cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]",
                        selected?.id === s.id && "bg-[#DEECF9]"
                      )}
                      onClick={() => setSelected(s)}
                    >
                      <td className="px-3 py-2.5">
                        <div className="font-medium" style={{ color: OFFICE.text }}>{s.submitter}</div>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">
                        {new Date(s.submittedAt).toLocaleString()}
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        {Object.entries(s.data).slice(0, 2).map(([k, v]) => (
                          <div key={k}>
                            <span className="text-muted-foreground">{k}:</span> {String(v)}
                          </div>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3">
          <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 p-3">
          {selected ? (
            <>
              <div className="text-xs text-muted-foreground">
                {new Date(selected.submittedAt).toLocaleString()}
              </div>
              {Object.entries(selected.data).map(([k, v]) => (
                <div key={k} className="rounded-[4px] border border-[#EDEBE9] p-2">
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{k}</div>
                  <div className="mt-0.5 text-sm" style={{ color: OFFICE.text }}>{String(v)}</div>
                </div>
              ))}
            </>
          ) : (
            <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-4 text-center text-xs text-muted-foreground">
              Select a submission to see details.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Analytics
// ────────────────────────────────────────────────────────────────────────────
function FormAnalytics({ form, submissions }: { form: FormBuilder; submissions: Submission[] }) {
  const daily = useMemo(() => {
    const map: Record<string, number> = {};
    submissions.forEach((s) => {
      const d = new Date(s.submittedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      map[d] = (map[d] || 0) + 1;
    });
    return Object.entries(map).map(([date, count]) => ({ date, count }));
  }, [submissions]);

  const fieldBreakdown = useMemo(() => {
    const field = form.fields.find((f) => ["select", "radio", "checkbox"].includes(f.type));
    if (!field || !field.options) return null;
    const counts = field.options.map((o) => ({
      name: o,
      value: submissions.filter((s) => s.data[field.label] === o).length,
    }));
    return { field, counts };
  }, [form, submissions]);

  const PIE_COLORS = ["#0078D4", "#107C10", "#A4262C", "#FFB900", "#5C2D91", "#008575"];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Inbox} label="Submissions" value={submissions.length} accent={OFFICE.primary} />
        <StatCard icon={ClipboardList} label="Fields" value={form.fields.length} accent={OFFICE.purple} />
        <StatCard icon={Type} label="Required Fields" value={form.fields.filter((f) => f.required).length} accent={OFFICE.danger} />
        <StatCard icon={BarChart3} label="Avg / Day" value={Math.round(submissions.length / 7)} accent={OFFICE.success} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Submissions Over Time</CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#605E5C" }} />
                <YAxis tick={{ fontSize: 10, fill: "#605E5C" }} />
                <Tooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Bar dataKey="count" fill="#5C2D91" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
              {fieldBreakdown ? `Breakdown: ${fieldBreakdown.field.label}` : "No breakdown available"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            {fieldBreakdown ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={fieldBreakdown.counts} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {fieldBreakdown.counts.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
                Add a select/radio field to see breakdowns.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
