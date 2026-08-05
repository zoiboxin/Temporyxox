"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/stores/app-store";
import { OryxLogo } from "@/components/oryxos/shared/oryx-logo";
import {
  ArrowLeft, ArrowRight, Search, Check, Star, Package, Layers,
  Users, ShoppingCart, Target, FileText, MessageSquare, Wallet,
  BarChart3, CheckSquare, Wrench, CreditCard, Receipt, TrendingUp,
  ClipboardList, Calendar, BookUser, StickyNote, Zap, ShieldCheck,
} from "lucide-react";

interface ModuleCatalogItem {
  name: string;
  description: string;
  icon: string;
  color: string;
  price: number;
  priceLabel: string;
  features: string[];
  category: string;
  isPopular?: boolean;
  isStackApp?: boolean;
}

const MODULE_CATALOG: ModuleCatalogItem[] = [
  { name: "CRM", description: "Customer Relationship Management", icon: "Users", color: "#0078D4", price: 12, priceLabel: "/user/mo", features: ["Contact Management", "Lead Tracking", "Sales Pipeline"], category: "Sales" },
  { name: "HRM", description: "Human Resource Management", icon: "Users", color: "#107C10", price: 15, priceLabel: "/user/mo", features: ["Employee Records", "Attendance", "Leave Management"], category: "People", isPopular: true },
  { name: "Inventory", description: "Stock & Warehouse Management", icon: "Package", color: "#D83B01", price: 12, priceLabel: "/user/mo", features: ["Stock Tracking", "Warehouses", "Reorder Alerts"], category: "Operations" },
  { name: "Project Management", description: "Project Planning & Execution", icon: "Target", color: "#5C2D91", price: 12, priceLabel: "/user/mo", features: ["Project Tracking", "Task Management", "Milestones"], category: "Operations", isPopular: true },
  { name: "Billing", description: "Invoicing & Financial Tracking", icon: "CreditCard", color: "#008575", price: 10, priceLabel: "/user/mo", features: ["Invoicing", "Recurring Billing", "Credit Notes"], category: "Finance" },
  { name: "Expenses", description: "Expense Tracking & Approvals", icon: "Receipt", color: "#A4262C", price: 8, priceLabel: "/user/mo", features: ["Expense Claims", "Approvals", "Budget Tracking"], category: "Finance" },
  { name: "Finance", description: "Financial Management & Reporting", icon: "Wallet", color: "#008575", price: 15, priceLabel: "/user/mo", features: ["Accounts Receivable", "Payable", "Financial Reports"], category: "Finance" },
  { name: "Documents", description: "Document Storage & Management", icon: "FileText", color: "#605E5C", price: 8, priceLabel: "/user/mo", features: ["File Storage", "Version Control", "Sharing"], category: "Productivity" },
  { name: "Forms", description: "Form Builder & Submissions", icon: "ClipboardList", color: "#0078D4", price: 8, priceLabel: "/user/mo", features: ["Drag & Drop Builder", "Submissions", "Analytics"], category: "Productivity" },
  { name: "Assets", description: "Asset Tracking & Maintenance", icon: "Wrench", color: "#D83B01", price: 10, priceLabel: "/user/mo", features: ["Asset Registry", "Maintenance", "Depreciation"], category: "Operations" },
  { name: "Tasks", description: "Task & To-Do Management", icon: "CheckSquare", color: "#107C10", price: 8, priceLabel: "/user/mo", features: ["Task Boards", "Assignments", "Deadlines"], category: "Productivity" },
  { name: "Analytics", description: "Business Intelligence & Reports", icon: "TrendingUp", color: "#5C2D91", price: 12, priceLabel: "/user/mo", features: ["Dashboards", "Custom Reports", "KPI Tracking"], category: "Intelligence" },
  // Stack Apps (Free)
  { name: "Messaging", description: "Internal Communication Hub", icon: "MessageSquare", color: "#6264A7", price: 0, priceLabel: "Free", features: ["Direct Messages", "Group Chats", "Notifications"], category: "Communication", isStackApp: true },
  { name: "Sticky Notes", description: "Quick Notes & Reminders", icon: "StickyNote", color: "#FFB900", price: 0, priceLabel: "Free", features: ["Floating Notes", "Pin & Organize", "Color Coded"], category: "Productivity", isStackApp: true },
  { name: "Security Center", description: "Security Monitoring & Logs", icon: "ShieldCheck", color: "#A4262C", price: 0, priceLabel: "Free", features: ["Audit Logs", "Security Events", "Alerts"], category: "Intelligence", isStackApp: true },
  { name: "Calendar", description: "Event Scheduling & Planning", icon: "Calendar", color: "#0078D4", price: 0, priceLabel: "Free", features: ["Events", "Scheduling", "Reminders"], category: "Productivity", isStackApp: true },
  { name: "QuickDrop", description: "Quick Clipboard & Snippets", icon: "Zap", color: "#107C10", price: 0, priceLabel: "Free", features: ["Quick Paste", "Snippets", "Pin Items"], category: "Productivity", isStackApp: true },
  { name: "Contacts", description: "Personal Contact Directory", icon: "BookUser", color: "#0078D4", price: 0, priceLabel: "Free", features: ["Contact Cards", "Search", "Import/Export"], category: "People", isStackApp: true },
];

const iconMap: Record<string, React.ElementType> = {
  Users, ShoppingCart, Package, Target, FileText, MessageSquare, Wallet,
  BarChart3, CheckSquare, Wrench, CreditCard, Receipt, TrendingUp,
  ClipboardList, Calendar, BookUser, StickyNote, Zap, ShieldCheck, Layers, Star,
};

export function ModuleSelectionPage() {
  const navigate = useAppStore((s) => s.navigate);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [activeFilter, setActiveFilter] = useState<"all" | "selected">("all");

  // Default select all stack apps
  useEffect(() => {
    const stackNames = MODULE_CATALOG.filter(m => m.isStackApp).map(m => m.name);
    // Also restore from localStorage
    const saved = localStorage.getItem("oryxos_selected_modules");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setSelectedModules(parsed);
        else setSelectedModules(stackNames);
      } catch { setSelectedModules(stackNames); }
    } else {
      setSelectedModules(stackNames);
    }
  }, []);

  const toggleModule = (name: string) => {
    setSelectedModules(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]);
  };

  const popularModules = MODULE_CATALOG.filter(m => m.isPopular && !m.isStackApp);
  const stackModules = MODULE_CATALOG.filter(m => m.isStackApp);
  const otherModules = MODULE_CATALOG.filter(m => !m.isPopular && !m.isStackApp);

  const filterBySearch = (list: ModuleCatalogItem[]) => list.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(searchTerm.toLowerCase()) || m.description.toLowerCase().includes(searchTerm.toLowerCase());
    if (activeFilter === "selected") return matchesSearch && selectedModules.includes(m.name);
    return matchesSearch;
  });

  const filteredPopular = filterBySearch(popularModules);
  const filteredOther = filterBySearch(otherModules);
  const filteredStack = filterBySearch(stackModules);

  const monthlyTotal = selectedModules.reduce((sum, name) => {
    const mod = MODULE_CATALOG.find(m => m.name === name);
    return sum + (mod?.price || 0);
  }, 0);

  const handleContinue = () => {
    localStorage.setItem("oryxos_selected_modules", JSON.stringify(selectedModules));
    navigate("signup");
  };

  const renderModuleCard = (module: ModuleCatalogItem) => {
    const isSelected = selectedModules.includes(module.name);
    const IconComp = iconMap[module.icon] || Package;
    return (
      <motion.div
        key={module.name}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        onClick={() => toggleModule(module.name)}
        className={`group relative p-5 rounded-[4px] border transition-all duration-300 cursor-pointer ${
          isSelected
            ? "border-[#0078D4] bg-[#0078D4]/5 ring-1 ring-[#0078D4]/20 shadow-sm"
            : "border-border bg-card hover:border-[#0078D4]/30 hover:shadow-sm"
        }`}
      >
        {module.isPopular && <div className="absolute -top-2.5 left-4 px-2 py-0.5 bg-[#FFB900] text-white text-[10px] font-bold uppercase tracking-wider rounded-[2px]">Popular</div>}
        {module.isStackApp && <div className="absolute -top-2.5 right-4 px-2 py-0.5 bg-[#0078D4] text-white text-[10px] font-bold uppercase tracking-wider rounded-[2px]">Stack</div>}
        <div className="flex items-start justify-between mb-3">
          <div className="w-11 h-11 rounded-[4px] flex items-center justify-center" style={{ backgroundColor: `${module.color}15`, color: module.color }}>
            <IconComp className="w-5 h-5" />
          </div>
          <div className="text-right">
            {module.price === 0 || module.isStackApp ? (
              <span className="text-sm font-bold text-[#107C10]">FREE</span>
            ) : (
              <>
                <span className="text-lg font-bold">${module.price}</span>
                <span className="text-[10px] text-muted-foreground block">/user/mo</span>
              </>
            )}
          </div>
        </div>
        <div className="space-y-1 mb-3">
          <div className="flex items-center gap-1.5">
            <h3 className="font-semibold text-[14px]">{module.name}</h3>
            {module.isPopular && <Star className="w-3 h-3 fill-[#FFB900] text-[#FFB900]" />}
          </div>
          <p className="text-[12px] text-muted-foreground leading-relaxed">{module.description}</p>
        </div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {module.features.slice(0, 2).map(f => (
            <span key={f} className={`text-[10px] font-medium px-2 py-0.5 rounded-[4px] border ${isSelected ? "text-[#0078D4] bg-[#0078D4]/10 border-[#0078D4]/20" : "text-muted-foreground bg-muted/50 border-border"}`}>{f}</span>
          ))}
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          {isSelected ? (
            <span className="text-[11px] font-semibold text-[#0078D4]">Selected</span>
          ) : (
            <span className="text-[11px] text-muted-foreground">Click to add</span>
          )}
          <div>
            {isSelected ? (
              <div className="w-5 h-5 bg-[#0078D4] text-white rounded-[4px] flex items-center justify-center shadow-sm"><Check size={12} strokeWidth={3} /></div>
            ) : (
              <div className="w-5 h-5 border border-border bg-card rounded-[4px] group-hover:border-[#0078D4] transition-colors" />
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-background">
      {/* Top Navbar */}
      <nav className="fixed top-0 left-0 right-0 h-14 border-b border-border bg-card z-50 shadow-sm">
        <div className="max-w-[1400px] mx-auto h-full px-6 flex items-center justify-between">
          <OryxLogo size={26} />
          <button onClick={() => navigate("landing")} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Home
          </button>
        </div>
      </nav>

      <div className="pt-24 pb-44">
        {/* Header */}
        <div className="max-w-[1400px] mx-auto px-6 text-center mb-10">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <h1 className="text-[32px] font-bold mb-3">Tailor your experience</h1>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm mb-8">Select the modules that fit your business needs. You can always add more later.</p>
          </motion.div>

          <div className="max-w-md mx-auto relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search modules..." className="w-full h-11 bg-card border border-border rounded-[4px] pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#0078D4]/20 focus:border-[#0078D4] transition-colors shadow-sm" />
          </div>

          <div className="flex justify-center gap-2">
            <button onClick={() => setActiveFilter("all")} className={`px-4 py-1.5 text-xs font-semibold rounded-[4px] transition-colors ${activeFilter === "all" ? "bg-[#0078D4] text-white" : "bg-card border border-border text-muted-foreground hover:text-foreground"}`}>All ({MODULE_CATALOG.length})</button>
            <button onClick={() => setActiveFilter("selected")} className={`px-4 py-1.5 text-xs font-semibold rounded-[4px] transition-colors ${activeFilter === "selected" ? "bg-[#0078D4] text-white" : "bg-card border border-border text-muted-foreground hover:text-foreground"}`}>Selected ({selectedModules.length})</button>
          </div>
        </div>

        {/* Module Sections */}
        <div className="max-w-[1400px] mx-auto px-6 space-y-10">
          {filteredPopular.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Star className="w-4 h-4 fill-[#FFB900] text-[#FFB900]" />
                <h2 className="text-sm font-bold uppercase tracking-wider">Popular Modules</h2>
                <span className="text-xs text-muted-foreground">({filteredPopular.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">{filteredPopular.map(renderModuleCard)}</div>
            </div>
          )}

          {filteredOther.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Package className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-bold uppercase tracking-wider">Modules</h2>
                <span className="text-xs text-muted-foreground">({filteredOther.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">{filteredOther.map(renderModuleCard)}</div>
            </div>
          )}

          {filteredStack.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Layers className="w-4 h-4 text-[#0078D4]" />
                <h2 className="text-sm font-bold uppercase tracking-wider">Stack Apps</h2>
                <span className="text-xs text-muted-foreground">(default, free — {filteredStack.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">{filteredStack.map(renderModuleCard)}</div>
            </div>
          )}

          {filteredPopular.length === 0 && filteredOther.length === 0 && filteredStack.length === 0 && (
            <div className="py-20 text-center">
              <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">No modules found matching &ldquo;{searchTerm}&rdquo;</p>
              <button onClick={() => setSearchTerm("")} className="text-[#0078D4] uppercase text-xs font-bold tracking-widest mt-2 hover:underline">Clear Search</button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sticky Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t border-border z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.02)]">
        <div className="max-w-[1400px] mx-auto flex justify-between items-center">
          <div className="flex items-center gap-6">
            <div>
              <span className="text-[12px] text-muted-foreground">Selected</span>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold">{selectedModules.length} Modules</span>
                {monthlyTotal > 0 && (
                  <>
                    <div className="h-4 w-px bg-border" />
                    <span className="text-sm font-semibold text-[#0078D4]">${monthlyTotal}/user/mo</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => navigate("landing")} className="text-sm font-medium text-muted-foreground hover:text-foreground px-5 py-2.5 rounded-[4px] transition-colors">Cancel</button>
            <button onClick={handleContinue} className="flex items-center justify-center px-6 py-2.5 rounded-[4px] font-medium text-sm bg-[#0078D4] hover:bg-[#005A9E] text-white shadow-sm transition-all hover:-translate-y-px">
              Continue <ArrowRight className="w-4 h-4 ml-2" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
