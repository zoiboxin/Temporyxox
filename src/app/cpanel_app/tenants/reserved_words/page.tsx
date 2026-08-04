"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Lock, Plus, Search, Trash2, Shield } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const reservedWords = ["admin", "api", "app", "auth", "blog", "cdn", "cpanel", "dashboard", "demo", "dev", "help", "login", "mail", "news", "register", "settings", "signup", "support", "test", "www", "oryxos", "system", "root", "superuser", "platform", "manage", "portal", "secure", "ssl", "staging"];

export default function ReservedWordsPage() {
  const [words, setWords] = useState(reservedWords);
  const [search, setSearch] = useState("");
  const [newWord, setNewWord] = useState("");

  const filtered = words.filter(w => !search || w.includes(search.toLowerCase()));

  const addWord = () => {
    const w = newWord.toLowerCase().trim();
    if (!w) return;
    if (words.includes(w)) { toast.error(`"${w}" is already reserved`); return; }
    setWords([...words, w]);
    setNewWord("");
    toast.success(`"${w}" added to reserved words`);
  };

  const removeWord = (w: string) => { setWords(words.filter(x => x !== w)); toast.success(`"${w}" removed from reserved words`); };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Reserved Words</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Lock size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{words.length} reserved slugs · tenants cannot use these</span></p></div>
        <div className="max-w-3xl space-y-6">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4 flex items-center gap-2"><Shield className="w-5 h-5 text-[#0078D4]" />Add Reserved Word</h2>
            <div className="flex gap-2">
              <input value={newWord} onChange={e => setNewWord(e.target.value)} onKeyDown={e => e.key === "Enter" && addWord()} placeholder="Enter word to reserve (e.g. billing)" className="cpanel-input flex-1" />
              <button onClick={addWord} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2 rounded-[4px] text-sm font-semibold flex items-center gap-2"><Plus className="w-4 h-4" /> Add</button>
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EDEBE9] dark:border-white/10 flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Reserved Words List</h2>
              <div className="relative"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="h-8 pl-8 pr-3 text-xs border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] w-40" /></div>
            </div>
            <div className="p-4 flex flex-wrap gap-2">
              {filtered.map(w => (
                <div key={w} className="group flex items-center gap-2 px-3 py-1.5 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] border border-[#EDEBE9] dark:border-white/10">
                  <span className="text-[12px] font-mono font-medium text-[#323130] dark:text-white">{w}</span>
                  <button onClick={() => removeWord(w)} className="opacity-0 group-hover:opacity-100 transition-opacity text-[#A4262C] hover:text-[#A4262C]/70"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
              {filtered.length === 0 && <p className="text-[#605E5C] text-sm py-4">No reserved words found</p>}
            </div>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
