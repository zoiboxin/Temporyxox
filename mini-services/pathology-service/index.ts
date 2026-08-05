/**
 * OryxOS Pathology Lab Microservice — Port 3020
 * Independent database for pathology lab operations (tests, patients, samples, reports, equipment, reagents)
 *
 * Architecture: Each module microservice has its own SQLite database (pathology.db)
 * The Next.js frontend calls this via: fetch('/api/pathology/...')
 *
 * Polyglot Contract:
 *   GET    /health                       → { status, service, port, uptime }
 *   GET    /api/tests
 *   POST   /api/tests
 *   GET    /api/tests/:id
 *   PUT    /api/tests/:id
 *   DELETE /api/tests/:id
 *   GET    /api/patients
 *   POST   /api/patients
 *   GET    /api/patients/:id
 *   PUT    /api/patients/:id
 *   DELETE /api/patients/:id
 *   GET    /api/samples?q=&status=&priority=&patientId=&testId=
 *   POST   /api/samples
 *   GET    /api/samples/:id
 *   PUT    /api/samples/:id
 *   DELETE /api/samples/:id
 *   GET    /api/reports?status=&patientId=&testId=&flag=
 *   POST   /api/reports
 *   GET    /api/reports/:id
 *   PUT    /api/reports/:id
 *   DELETE /api/reports/:id
 *   GET    /api/equipment
 *   POST   /api/equipment
 *   GET    /api/equipment/:id
 *   PUT    /api/equipment/:id
 *   DELETE /api/equipment/:id
 *   GET    /api/reagents?status=&category=
 *   POST   /api/reagents
 *   GET    /api/reagents/:id
 *   PUT    /api/reagents/:id
 *   DELETE /api/reagents/:id
 *   GET    /api/dashboard                → totals & breakdown
 *
 * Tenant isolation: all tables include `tenantId`; resolved from `x-tenant-id` header.
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3020;
const DB_PATH = "pathology.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS pathology_tests (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT,
    sampleType TEXT,
    department TEXT,
    method TEXT,
    turnaroundHours INTEGER DEFAULT 24,
    price REAL DEFAULT 0,
    referenceRange TEXT,
    unit TEXT,
    status TEXT DEFAULT 'active',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS pathology_patients (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    mrn TEXT NOT NULL,
    name TEXT NOT NULL,
    dob TEXT,
    gender TEXT,
    phone TEXT,
    email TEXT,
    bloodGroup TEXT,
    address TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS pathology_samples (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    sampleId TEXT NOT NULL,
    patientId TEXT NOT NULL,
    testId TEXT NOT NULL,
    collectedBy TEXT,
    collectedAt TEXT,
    receivedAt TEXT,
    status TEXT DEFAULT 'collected',
    priority TEXT DEFAULT 'routine',
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (patientId) REFERENCES pathology_patients(id) ON DELETE CASCADE,
    FOREIGN KEY (testId) REFERENCES pathology_tests(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS pathology_reports (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    sampleId TEXT NOT NULL,
    patientId TEXT NOT NULL,
    testId TEXT NOT NULL,
    result TEXT,
    unit TEXT,
    flag TEXT DEFAULT 'normal',
    interpretation TEXT,
    technicianId TEXT,
    pathologistId TEXT,
    verifiedBy TEXT,
    reportedAt TEXT,
    status TEXT DEFAULT 'draft',
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (sampleId) REFERENCES pathology_samples(id) ON DELETE CASCADE,
    FOREIGN KEY (patientId) REFERENCES pathology_patients(id) ON DELETE CASCADE,
    FOREIGN KEY (testId) REFERENCES pathology_tests(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS pathology_equipment (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    code TEXT,
    manufacturer TEXT,
    model TEXT,
    serial TEXT,
    category TEXT,
    location TEXT,
    status TEXT DEFAULT 'operational',
    lastCalibration TEXT,
    nextCalibration TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS pathology_reagents (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    code TEXT,
    manufacturer TEXT,
    catalogNumber TEXT,
    category TEXT,
    unit TEXT,
    stockQty REAL DEFAULT 0,
    minQty REAL DEFAULT 0,
    reorderLevel REAL DEFAULT 0,
    expiryDate TEXT,
    lotNumber TEXT,
    status TEXT DEFAULT 'in-stock',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_tests_tenant ON pathology_tests(tenantId);
  CREATE INDEX IF NOT EXISTS idx_tests_category ON pathology_tests(category);
  CREATE INDEX IF NOT EXISTS idx_tests_status ON pathology_tests(status);
  CREATE INDEX IF NOT EXISTS idx_patients_tenant ON pathology_patients(tenantId);
  CREATE INDEX IF NOT EXISTS idx_patients_mrn ON pathology_patients(mrn);
  CREATE INDEX IF NOT EXISTS idx_samples_tenant ON pathology_samples(tenantId);
  CREATE INDEX IF NOT EXISTS idx_samples_status ON pathology_samples(status);
  CREATE INDEX IF NOT EXISTS idx_samples_priority ON pathology_samples(priority);
  CREATE INDEX IF NOT EXISTS idx_samples_patient ON pathology_samples(patientId);
  CREATE INDEX IF NOT EXISTS idx_samples_test ON pathology_samples(testId);
  CREATE INDEX IF NOT EXISTS idx_reports_tenant ON pathology_reports(tenantId);
  CREATE INDEX IF NOT EXISTS idx_reports_status ON pathology_reports(status);
  CREATE INDEX IF NOT EXISTS idx_reports_flag ON pathology_reports(flag);
  CREATE INDEX IF NOT EXISTS idx_reports_patient ON pathology_reports(patientId);
  CREATE INDEX IF NOT EXISTS idx_reports_test ON pathology_reports(testId);
  CREATE INDEX IF NOT EXISTS idx_equipment_tenant ON pathology_equipment(tenantId);
  CREATE INDEX IF NOT EXISTS idx_equipment_status ON pathology_equipment(status);
  CREATE INDEX IF NOT EXISTS idx_reagents_tenant ON pathology_reagents(tenantId);
  CREATE INDEX IF NOT EXISTS idx_reagents_status ON pathology_reagents(status);
  CREATE INDEX IF NOT EXISTS idx_reagents_category ON pathology_reagents(category);
`);

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Cookie",
    "Access-Control-Allow-Credentials": "true",
  };
}

function json(data: any, status = 200) {
  return { status, headers: { "Content-Type": "application/json", ...corsHeaders() }, body: JSON.stringify(data) };
}

function getId() {
  return "pat_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

function parseBody(req: any): Promise<any> {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk: any) => (body += chunk));
    req.on("end", () => {
      try { resolve(JSON.parse(body)); } catch { resolve({}); }
    });
  });
}

function getTenantId(req: any): string {
  const tenantId = req.headers["x-tenant-id"] || req.headers["x-oryxos-tenant"];
  return tenantId || "default-tenant";
}

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function daysAhead(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// ═══════════════════════════════════════════════════════════════
// Seed data
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM pathology_tests").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";

  const tests = [
    { code: "CBC-001", name: "Complete Blood Count (CBC)", category: "Hematology", sampleType: "Whole Blood EDTA", department: "Hematology", method: "Automated Cell Counter", tat: 4, price: 80, ref: "WBC 4.0-11.0 x10^9/L", unit: "x10^9/L" },
    { code: "GLU-F", name: "Glucose Fasting", category: "Biochemistry", sampleType: "Serum", department: "Biochemistry", method: "Hexokinase", tat: 2, price: 45, ref: "70-99 mg/dL", unit: "mg/dL" },
    { code: "LIPID", name: "Lipid Profile", category: "Biochemistry", sampleType: "Serum", department: "Biochemistry", method: "Enzymatic Colorimetric", tat: 6, price: 130, ref: "Total Chol <200 mg/dL", unit: "mg/dL" },
    { code: "LFT", name: "Liver Function Test", category: "Biochemistry", sampleType: "Serum", department: "Biochemistry", method: "Spectrophotometry", tat: 6, price: 150, ref: "ALT 7-56 U/L", unit: "U/L" },
    { code: "KFT", name: "Kidney Function Test", category: "Biochemistry", sampleType: "Serum", department: "Biochemistry", method: "Jaffe Method", tat: 6, price: 140, ref: "Creatinine 0.6-1.2 mg/dL", unit: "mg/dL" },
    { code: "TSH", name: "Thyroid Panel (TSH)", category: "Biochemistry", sampleType: "Serum", department: "Biochemistry", method: "CLIA", tat: 8, price: 110, ref: "0.4-4.0 mIU/L", unit: "mIU/L" },
    { code: "HBA1C", name: "HbA1c", category: "Biochemistry", sampleType: "Whole Blood EDTA", department: "Biochemistry", method: "HPLC", tat: 6, price: 95, ref: "<5.7%", unit: "%" },
    { code: "URINE-R", name: "Urine Routine & Microscopy", category: "Clinical Pathology", sampleType: "Urine Random", department: "Clinical Pathology", method: "Dipstick + Microscopy", tat: 3, price: 50, ref: "Negative", unit: "qualitative" },
    { code: "BG-ABO", name: "Blood Group ABO/Rh", category: "Hematology", sampleType: "Whole Blood", department: "Hematology", method: "Agglutination", tat: 1, price: 35, ref: "A/B/AB/O + Rh", unit: "type" },
    { code: "DENGUE-NS1", name: "Dengue NS1 Antigen", category: "Serology", sampleType: "Serum", department: "Serology", method: "ELISA", tat: 5, price: 120, ref: "Negative", unit: "qualitative" },
  ];
  const testInsert = db.prepare(`INSERT INTO pathology_tests (id, tenantId, code, name, category, sampleType, department, method, turnaroundHours, price, referenceRange, unit, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const testIds: string[] = [];
  tests.forEach(t => { const id = getId(); testIds.push(id); testInsert.run(id, tid, t.code, t.name, t.category, t.sampleType, t.department, t.method, t.tat, t.price, t.ref, t.unit, "active"); });

  const patients = [
    { mrn: "MRN-1001", name: "Ahmed Al-Rashid", dob: "1985-03-14", gender: "M", phone: "+974 5551 0098", email: "ahmed.rashid@example.qa", bg: "O+", address: "West Bay, Doha, Qatar" },
    { mrn: "MRN-1002", name: "Fatima Al-Sayed", dob: "1992-07-22", gender: "F", phone: "+974 5566 4412", email: "fatima.sayed@example.qa", bg: "A+", address: "Al Sadd, Doha, Qatar" },
    { mrn: "MRN-1003", name: "Mohammed Al-Thani", dob: "1978-11-05", gender: "M", phone: "+974 5508 7733", email: "m.thani@example.qa", bg: "B+", address: "Al Rayyan, Qatar" },
    { mrn: "MRN-1004", name: "Aisha Al-Kuwari", dob: "1995-01-30", gender: "F", phone: "+974 5522 8890", email: "aisha.k@example.qa", bg: "AB+", address: "Lusail, Qatar" },
    { mrn: "MRN-1005", name: "Khalid Al-Misnad", dob: "1970-09-12", gender: "M", phone: "+974 5544 6677", email: "k.misnad@example.qa", bg: "O-", address: "Al Wakra, Qatar" },
    { mrn: "MRN-1006", name: "Noor Al-Baker", dob: "1988-05-18", gender: "F", phone: "+974 5577 9911", email: "noor.baker@example.qa", bg: "A-", address: "The Pearl, Doha, Qatar" },
  ];
  const patInsert = db.prepare(`INSERT INTO pathology_patients (id, tenantId, mrn, name, dob, gender, phone, email, bloodGroup, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const patientIds: string[] = [];
  patients.forEach(p => { const id = getId(); patientIds.push(id); patInsert.run(id, tid, p.mrn, p.name, p.dob, p.gender, p.phone, p.email, p.bg, p.address); });

  const samples = [
    { sid: "SMP-24001", patient: 0, test: 0, by: "Lab Tech — Sana Ali", collectedAt: daysAgo(1) + "T07:30:00", receivedAt: daysAgo(1) + "T08:00:00", status: "completed", priority: "routine", notes: "Fasting sample" },
    { sid: "SMP-24002", patient: 1, test: 1, by: "Lab Tech — Sana Ali", collectedAt: daysAgo(1) + "T08:15:00", receivedAt: daysAgo(1) + "T08:40:00", status: "processing", priority: "urgent", notes: "Patient symptomatic" },
    { sid: "SMP-24003", patient: 2, test: 4, by: "Lab Tech — Omar Farouk", collectedAt: daysAgo(2) + "T09:00:00", receivedAt: daysAgo(2) + "T09:30:00", status: "completed", priority: "routine", notes: null },
    { sid: "SMP-24004", patient: 3, test: 2, by: "Lab Tech — Omar Farouk", collectedAt: daysAgo(0) + "T10:20:00", receivedAt: null, status: "collected", priority: "stat", notes: "STAT — doctor request" },
    { sid: "SMP-24005", patient: 4, test: 8, by: "Lab Tech — Sana Ali", collectedAt: daysAgo(0) + "T11:00:00", receivedAt: daysAgo(0) + "T11:25:00", status: "received", priority: "routine", notes: "Pre-surgical workup" },
    { sid: "SMP-24006", patient: 5, test: 5, by: "Lab Tech — Omar Farouk", collectedAt: daysAgo(3) + "T14:00:00", receivedAt: daysAgo(3) + "T14:20:00", status: "rejected", priority: "routine", notes: "Hemolysed sample — recollect" },
    { sid: "SMP-24007", patient: 0, test: 9, by: "Lab Tech — Sana Ali", collectedAt: daysAgo(0) + "T13:45:00", receivedAt: daysAgo(0) + "T14:10:00", status: "received", priority: "urgent", notes: "Suspected dengue fever" },
    { sid: "SMP-24008", patient: 2, test: 6, by: "Lab Tech — Omar Farouk", collectedAt: daysAgo(1) + "T16:30:00", receivedAt: daysAgo(1) + "T17:00:00", status: "processing", priority: "routine", notes: "Diabetes monitoring" },
  ];
  const sampleInsert = db.prepare(`INSERT INTO pathology_samples (id, tenantId, sampleId, patientId, testId, collectedBy, collectedAt, receivedAt, status, priority, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const sampleIds: string[] = [];
  samples.forEach(s => {
    const id = getId();
    sampleIds.push(id);
    sampleInsert.run(id, tid, s.sid, patientIds[s.patient], testIds[s.test], s.by, s.collectedAt, s.receivedAt, s.status, s.priority, s.notes);
  });

  const reports = [
    { sample: 0, patient: 0, test: 0, result: "7.8", unit: "x10^9/L", flag: "high", interp: "Mild leukocytosis — consistent with mild infection.", tech: "Tech-001", path: "Dr. Huda Mahmoud", verifiedBy: null, reportedAt: daysAgo(1), status: "pending-review" },
    { sample: 1, patient: 1, test: 1, result: "145", unit: "mg/dL", flag: "high", interp: "Fasting glucose elevated — suggestive of impaired glucose tolerance / diabetes mellitus.", tech: "Tech-002", path: null, verifiedBy: null, reportedAt: null, status: "draft" },
    { sample: 2, patient: 2, test: 4, result: "1.4", unit: "mg/dL", flag: "high", interp: "Creatinine mildly elevated. Recommend hydration & repeat in 1 week.", tech: "Tech-002", path: "Dr. Huda Mahmoud", verifiedBy: "Dr. Huda Mahmoud", reportedAt: daysAgo(2), status: "verified" },
    { sample: 4, patient: 4, test: 8, result: "O+", unit: "type", flag: "normal", interp: "Blood group O Rh-positive.", tech: "Tech-001", path: "Dr. Huda Mahmoud", verifiedBy: "Dr. Huda Mahmoud", reportedAt: daysAgo(0), status: "published" },
    { sample: 5, patient: 5, test: 5, result: "6.8", unit: "mIU/L", flag: "critical", interp: "TSH markedly elevated — strongly suggestive of hypothyroidism. Endocrinology referral recommended.", tech: "Tech-002", path: "Dr. Huda Mahmoud", verifiedBy: "Dr. Huda Mahmoud", reportedAt: daysAgo(3), status: "amended" },
    { sample: 7, patient: 2, test: 6, result: "8.4", unit: "%", flag: "critical", interp: "HbA1c above target — diabetes poorly controlled. Treatment review required.", tech: "Tech-001", path: "Dr. Huda Mahmoud", verifiedBy: null, reportedAt: null, status: "pending-review" },
  ];
  const reportInsert = db.prepare(`INSERT INTO pathology_reports (id, tenantId, sampleId, patientId, testId, result, unit, flag, interpretation, technicianId, pathologistId, verifiedBy, reportedAt, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  reports.forEach(r => {
    reportInsert.run(getId(), tid, sampleIds[r.sample], patientIds[r.patient], testIds[r.test], r.result, r.unit, r.flag, r.interp, r.tech, r.path, r.verifiedBy, r.reportedAt, r.status);
  });

  const equipment = [
    { name: "Hematology Analyzer", code: "EQ-HM-001", mfr: "Sysmex", model: "XN-1000", serial: "SMX-XN1000-44881", category: "Analyzer", location: "Hematology Lab", status: "operational", lastCalib: daysAgo(30), nextCalib: daysAhead(60), notes: "Daily QC passed" },
    { name: "Centrifuge", code: "EQ-CF-001", mfr: "Eppendorf", model: "5810R", serial: "EPP-5810R-22104", category: "Centrifuge", location: "Sample Prep", status: "operational", lastCalib: daysAgo(60), nextCalib: daysAhead(30), notes: "Refrigerated unit" },
    { name: "Microscope", code: "EQ-MS-001", mfr: "Olympus", model: "CX23", serial: "OLY-CX23-99812", category: "Microscope", location: "Clinical Pathology", status: "operational", lastCalib: daysAgo(90), nextCalib: daysAhead(90), notes: null },
    { name: "Biochemistry Analyzer", code: "EQ-BC-001", mfr: "Roche", model: "Cobas c311", serial: "RCH-C311-77410", category: "Analyzer", location: "Biochemistry Lab", status: "maintenance", lastCalib: daysAgo(45), nextCalib: daysAhead(5), notes: "Pending lamp replacement — service scheduled" },
    { name: "Incubator", code: "EQ-IN-001", mfr: "Memmert", model: "IN160", serial: "MMT-IN160-55012", category: "Incubator", location: "Microbiology", status: "calibration-due", lastCalib: daysAgo(180), nextCalib: daysAgo(2), notes: "Temperature calibration overdue" },
  ];
  const eqInsert = db.prepare(`INSERT INTO pathology_equipment (id, tenantId, name, code, manufacturer, model, serial, category, location, status, lastCalibration, nextCalibration, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  equipment.forEach(e => eqInsert.run(getId(), tid, e.name, e.code, e.mfr, e.model, e.serial, e.category, e.location, e.status, e.lastCalib, e.nextCalib, e.notes));

  const reagents = [
    { name: "CBC Diluent", code: "RG-CBC-01", mfr: "Sysmex", cat: "CELLPACK", category: "Hematology", unit: "L", stock: 4, min: 2, reorder: 3, expiry: daysAhead(120), lot: "LOT-CP-2024-08", status: "in-stock" },
    { name: "Glucose Reagent", code: "RG-GLU-01", mfr: "Roche", cat: "GLU3", category: "Biochemistry", unit: "mL", stock: 60, min: 30, reorder: 40, expiry: daysAhead(90), lot: "LOT-GLU-4412", status: "in-stock" },
    { name: "ALT Reagent", code: "RG-ALT-01", mfr: "Roche", cat: "ALTL", category: "Biochemistry", unit: "mL", stock: 12, min: 20, reorder: 25, expiry: daysAhead(45), lot: "LOT-ALT-7710", status: "low-stock" },
    { name: "TSH Reagent", code: "RG-TSH-01", mfr: "Roche", cat: "TSH3", category: "Immunoassay", unit: "mL", stock: 0, min: 15, reorder: 20, expiry: daysAhead(60), lot: "LOT-TSH-3320", status: "out-of-stock" },
    { name: "Dengue NS1 ELISA Kit", code: "RG-DNG-01", mfr: "SD Biosensor", cat: "NS1 Ag", category: "Serology", unit: "test", stock: 48, min: 20, reorder: 30, expiry: daysAgo(10), lot: "LOT-DNG-2024-03", status: "expired" },
    { name: "Urine Dipstick (10-param)", code: "RG-URN-01", mfr: "Siemens", cat: "Multistix 10SG", category: "Clinical Pathology", unit: "strips", stock: 120, min: 50, reorder: 75, expiry: daysAhead(210), lot: "LOT-URN-1188", status: "in-stock" },
  ];
  const rgInsert = db.prepare(`INSERT INTO pathology_reagents (id, tenantId, name, code, manufacturer, catalogNumber, category, unit, stockQty, minQty, reorderLevel, expiryDate, lotNumber, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  reagents.forEach(r => rgInsert.run(getId(), tid, r.name, r.code, r.mfr, r.cat, r.category, r.unit, r.stock, r.min, r.reorder, r.expiry, r.lot, r.status));

  console.log(`[pathology-service] Seeded ${tests.length} tests, ${patients.length} patients, ${samples.length} samples, ${reports.length} reports, ${equipment.length} equipment, ${reagents.length} reagents`);
}

seedIfEmpty();

// ═══════════════════════════════════════════════════════════════
// Generic helpers
// ═══════════════════════════════════════════════════════════════

function buildUpdateQuery(table: string, fields: string[], body: any) {
  const updates: string[] = [];
  const values: any[] = [];
  fields.forEach(f => {
    if (body[f] !== undefined) {
      updates.push(`${f} = ?`);
      values.push(body[f]);
    }
  });
  return { updates, values };
}

function sendResponse(res: any, payload: ReturnType<typeof json>) {
  res.writeHead(payload.status, payload.headers);
  res.end(payload.body);
}

// ═══════════════════════════════════════════════════════════════
// API Routes
// ═══════════════════════════════════════════════════════════════

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "", `http://localhost:${PORT}`);
  const path = url.pathname;
  const method = req.method || "GET";
  const tid = getTenantId(req);

  if (method === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  if (path === "/health") {
    sendResponse(res, json({ status: "ok", service: "pathology", port: PORT, uptime: process.uptime() }));
    return;
  }

  try {
    // ── Tests ──────────────────────────────────────────────
    if (path === "/api/tests" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const category = url.searchParams.get("category");
      const status = url.searchParams.get("status");
      let query = "SELECT * FROM pathology_tests WHERE tenantId = ?";
      const params: any[] = [tid];
      if (q) { query += " AND (name LIKE ? OR code LIKE ? OR sampleType LIKE ?)"; const p = `%${q}%`; params.push(p, p, p); }
      if (category) { query += " AND category = ?"; params.push(category); }
      if (status) { query += " AND status = ?"; params.push(status); }
      query += " ORDER BY createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }

    if (path === "/api/tests" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const code = body.code || `TST-${String(Date.now()).slice(-6)}`;
      db.prepare(`INSERT INTO pathology_tests (id, tenantId, code, name, category, sampleType, department, method, turnaroundHours, price, referenceRange, unit, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, code, body.name, body.category || null, body.sampleType || null, body.department || null, body.method || null, Number(body.turnaroundHours) || 24, Number(body.price) || 0, body.referenceRange || null, body.unit || null, body.status || "active");
      const item = db.prepare("SELECT * FROM pathology_tests WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }

    const testMatch = path.match(/^\/api\/tests\/([^\/]+)$/);
    if (testMatch) {
      const id = testMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM pathology_tests WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery("pathology_tests", ["code", "name", "category", "sampleType", "department", "method", "turnaroundHours", "price", "referenceRange", "unit", "status"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE pathology_tests SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM pathology_tests WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM pathology_tests WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Patients ───────────────────────────────────────────
    if (path === "/api/patients" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      let query = "SELECT * FROM pathology_patients WHERE tenantId = ?";
      const params: any[] = [tid];
      if (q) { query += " AND (name LIKE ? OR mrn LIKE ? OR phone LIKE ?)"; const p = `%${q}%`; params.push(p, p, p); }
      query += " ORDER BY createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }

    if (path === "/api/patients" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const mrn = body.mrn || `MRN-${String(Date.now()).slice(-6)}`;
      db.prepare(`INSERT INTO pathology_patients (id, tenantId, mrn, name, dob, gender, phone, email, bloodGroup, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, mrn, body.name, body.dob || null, body.gender || null, body.phone || null, body.email || null, body.bloodGroup || null, body.address || null);
      const item = db.prepare("SELECT * FROM pathology_patients WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }

    const patientMatch = path.match(/^\/api\/patients\/([^\/]+)$/);
    if (patientMatch) {
      const id = patientMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM pathology_patients WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        const samples = db.prepare("SELECT s.*, t.code as testCode, t.name as testName FROM pathology_samples s LEFT JOIN pathology_tests t ON s.testId = t.id WHERE s.patientId = ? ORDER BY s.createdAt DESC").all(id);
        sendResponse(res, json({ item: { ...item as any, samples } }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery("pathology_patients", ["mrn", "name", "dob", "gender", "phone", "email", "bloodGroup", "address"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE pathology_patients SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM pathology_patients WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM pathology_patients WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Samples ────────────────────────────────────────────
    if (path === "/api/samples" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const status = url.searchParams.get("status");
      const priority = url.searchParams.get("priority");
      const patientId = url.searchParams.get("patientId");
      const testId = url.searchParams.get("testId");
      let query = "SELECT s.*, p.name as patientName, p.mrn as patientMrn, t.code as testCode, t.name as testName, t.category as testCategory FROM pathology_samples s LEFT JOIN pathology_patients p ON s.patientId = p.id LEFT JOIN pathology_tests t ON s.testId = t.id WHERE s.tenantId = ?";
      const params: any[] = [tid];
      if (q) { query += " AND (s.sampleId LIKE ? OR p.name LIKE ? OR p.mrn LIKE ?)"; const p = `%${q}%`; params.push(p, p, p); }
      if (status) { query += " AND s.status = ?"; params.push(status); }
      if (priority) { query += " AND s.priority = ?"; params.push(priority); }
      if (patientId) { query += " AND s.patientId = ?"; params.push(patientId); }
      if (testId) { query += " AND s.testId = ?"; params.push(testId); }
      query += " ORDER BY s.createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }

    if (path === "/api/samples" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const sampleId = body.sampleId || `SMP-${String(Date.now()).slice(-6)}`;
      db.prepare(`INSERT INTO pathology_samples (id, tenantId, sampleId, patientId, testId, collectedBy, collectedAt, receivedAt, status, priority, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, sampleId, body.patientId, body.testId, body.collectedBy || null, body.collectedAt || null, body.receivedAt || null, body.status || "collected", body.priority || "routine", body.notes || null);
      const item = db.prepare("SELECT s.*, p.name as patientName, p.mrn as patientMrn, t.code as testCode, t.name as testName FROM pathology_samples s LEFT JOIN pathology_patients p ON s.patientId = p.id LEFT JOIN pathology_tests t ON s.testId = t.id WHERE s.id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }

    const sampleMatch = path.match(/^\/api\/samples\/([^\/]+)$/);
    if (sampleMatch) {
      const id = sampleMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT s.*, p.name as patientName, p.mrn as patientMrn, t.code as testCode, t.name as testName, t.category as testCategory FROM pathology_samples s LEFT JOIN pathology_patients p ON s.patientId = p.id LEFT JOIN pathology_tests t ON s.testId = t.id WHERE s.id = ? AND s.tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery("pathology_samples", ["sampleId", "patientId", "testId", "collectedBy", "collectedAt", "receivedAt", "status", "priority", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE pathology_samples SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT s.*, p.name as patientName, p.mrn as patientMrn, t.code as testCode, t.name as testName FROM pathology_samples s LEFT JOIN pathology_patients p ON s.patientId = p.id LEFT JOIN pathology_tests t ON s.testId = t.id WHERE s.id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM pathology_samples WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Reports ────────────────────────────────────────────
    if (path === "/api/reports" && method === "GET") {
      const status = url.searchParams.get("status");
      const patientId = url.searchParams.get("patientId");
      const testId = url.searchParams.get("testId");
      const flag = url.searchParams.get("flag");
      let query = "SELECT r.*, p.name as patientName, p.mrn as patientMrn, t.code as testCode, t.name as testName, s.sampleId as sampleCode FROM pathology_reports r LEFT JOIN pathology_patients p ON r.patientId = p.id LEFT JOIN pathology_tests t ON r.testId = t.id LEFT JOIN pathology_samples s ON r.sampleId = s.id WHERE r.tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND r.status = ?"; params.push(status); }
      if (patientId) { query += " AND r.patientId = ?"; params.push(patientId); }
      if (testId) { query += " AND r.testId = ?"; params.push(testId); }
      if (flag) { query += " AND r.flag = ?"; params.push(flag); }
      query += " ORDER BY r.createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }

    if (path === "/api/reports" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(`INSERT INTO pathology_reports (id, tenantId, sampleId, patientId, testId, result, unit, flag, interpretation, technicianId, pathologistId, verifiedBy, reportedAt, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.sampleId, body.patientId, body.testId, body.result || null, body.unit || null, body.flag || "normal", body.interpretation || null, body.technicianId || null, body.pathologistId || null, body.verifiedBy || null, body.reportedAt || null, body.status || "draft");
      const item = db.prepare("SELECT r.*, p.name as patientName, p.mrn as patientMrn, t.code as testCode, t.name as testName FROM pathology_reports r LEFT JOIN pathology_patients p ON r.patientId = p.id LEFT JOIN pathology_tests t ON r.testId = t.id WHERE r.id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }

    const reportMatch = path.match(/^\/api\/reports\/([^\/]+)$/);
    if (reportMatch) {
      const id = reportMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT r.*, p.name as patientName, p.mrn as patientMrn, p.dob as patientDob, p.gender as patientGender, p.bloodGroup as patientBloodGroup, t.code as testCode, t.name as testName, t.referenceRange, t.unit as testUnit, s.sampleId as sampleCode, s.collectedAt FROM pathology_reports r LEFT JOIN pathology_patients p ON r.patientId = p.id LEFT JOIN pathology_tests t ON r.testId = t.id LEFT JOIN pathology_samples s ON r.sampleId = s.id WHERE r.id = ? AND r.tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery("pathology_reports", ["sampleId", "patientId", "testId", "result", "unit", "flag", "interpretation", "technicianId", "pathologistId", "verifiedBy", "reportedAt", "status"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE pathology_reports SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT r.*, p.name as patientName, p.mrn as patientMrn, t.code as testCode, t.name as testName FROM pathology_reports r LEFT JOIN pathology_patients p ON r.patientId = p.id LEFT JOIN pathology_tests t ON r.testId = t.id WHERE r.id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM pathology_reports WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Equipment ──────────────────────────────────────────
    if (path === "/api/equipment" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const status = url.searchParams.get("status");
      let query = "SELECT * FROM pathology_equipment WHERE tenantId = ?";
      const params: any[] = [tid];
      if (q) { query += " AND (name LIKE ? OR code LIKE ? OR manufacturer LIKE ? OR serial LIKE ?)"; const p = `%${q}%`; params.push(p, p, p, p); }
      if (status) { query += " AND status = ?"; params.push(status); }
      query += " ORDER BY createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }

    if (path === "/api/equipment" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const code = body.code || `EQ-${String(Date.now()).slice(-6)}`;
      db.prepare(`INSERT INTO pathology_equipment (id, tenantId, name, code, manufacturer, model, serial, category, location, status, lastCalibration, nextCalibration, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.name, code, body.manufacturer || null, body.model || null, body.serial || null, body.category || null, body.location || null, body.status || "operational", body.lastCalibration || null, body.nextCalibration || null, body.notes || null);
      const item = db.prepare("SELECT * FROM pathology_equipment WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }

    const equipmentMatch = path.match(/^\/api\/equipment\/([^\/]+)$/);
    if (equipmentMatch) {
      const id = equipmentMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM pathology_equipment WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery("pathology_equipment", ["name", "code", "manufacturer", "model", "serial", "category", "location", "status", "lastCalibration", "nextCalibration", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE pathology_equipment SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM pathology_equipment WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM pathology_equipment WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Reagents ───────────────────────────────────────────
    if (path === "/api/reagents" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const status = url.searchParams.get("status");
      const category = url.searchParams.get("category");
      let query = "SELECT * FROM pathology_reagents WHERE tenantId = ?";
      const params: any[] = [tid];
      if (q) { query += " AND (name LIKE ? OR code LIKE ? OR manufacturer LIKE ? OR lotNumber LIKE ?)"; const p = `%${q}%`; params.push(p, p, p, p); }
      if (status) { query += " AND status = ?"; params.push(status); }
      if (category) { query += " AND category = ?"; params.push(category); }
      query += " ORDER BY createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }

    if (path === "/api/reagents" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const code = body.code || `RG-${String(Date.now()).slice(-6)}`;
      db.prepare(`INSERT INTO pathology_reagents (id, tenantId, name, code, manufacturer, catalogNumber, category, unit, stockQty, minQty, reorderLevel, expiryDate, lotNumber, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.name, code, body.manufacturer || null, body.catalogNumber || null, body.category || null, body.unit || null, Number(body.stockQty) || 0, Number(body.minQty) || 0, Number(body.reorderLevel) || 0, body.expiryDate || null, body.lotNumber || null, body.status || "in-stock");
      const item = db.prepare("SELECT * FROM pathology_reagents WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }

    const reagentMatch = path.match(/^\/api\/reagents\/([^\/]+)$/);
    if (reagentMatch) {
      const id = reagentMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM pathology_reagents WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery("pathology_reagents", ["name", "code", "manufacturer", "catalogNumber", "category", "unit", "stockQty", "minQty", "reorderLevel", "expiryDate", "lotNumber", "status"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE pathology_reagents SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM pathology_reagents WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM pathology_reagents WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Dashboard ──────────────────────────────────────────
    if (path === "/api/dashboard" && method === "GET") {
      const totalTests = (db.prepare("SELECT COUNT(*) as c FROM pathology_tests WHERE tenantId = ?").get(tid) as any).c;
      const totalPatients = (db.prepare("SELECT COUNT(*) as c FROM pathology_patients WHERE tenantId = ?").get(tid) as any).c;
      const totalSamples = (db.prepare("SELECT COUNT(*) as c FROM pathology_samples WHERE tenantId = ?").get(tid) as any).c;
      const pendingSamples = (db.prepare("SELECT COUNT(*) as c FROM pathology_samples WHERE tenantId = ? AND status IN ('collected','received','processing')").get(tid) as any).c;
      const completedReports = (db.prepare("SELECT COUNT(*) as c FROM pathology_reports WHERE tenantId = ? AND status IN ('verified','published','amended')").get(tid) as any).c;
      const criticalReports = (db.prepare("SELECT COUNT(*) as c FROM pathology_reports WHERE tenantId = ? AND flag = 'critical'").get(tid) as any).c;

      const equipmentStatus = db.prepare("SELECT status as name, COUNT(*) as count FROM pathology_equipment WHERE tenantId = ? GROUP BY status").all(tid);
      const reagentAlerts = (db.prepare("SELECT COUNT(*) as c FROM pathology_reagents WHERE tenantId = ? AND status IN ('low-stock','out-of-stock','expired')").get(tid) as any).c;

      const recentSamples = db.prepare("SELECT s.id, s.sampleId, s.status, s.priority, s.collectedAt, p.name as patientName, p.mrn as patientMrn, t.code as testCode, t.name as testName FROM pathology_samples s LEFT JOIN pathology_patients p ON s.patientId = p.id LEFT JOIN pathology_tests t ON s.testId = t.id WHERE s.tenantId = ? ORDER BY s.createdAt DESC LIMIT 5").all(tid);

      const testCategoryBreakdown = db.prepare("SELECT category as name, COUNT(*) as count FROM pathology_tests WHERE tenantId = ? GROUP BY category ORDER BY count DESC").all(tid);

      const samplesByStatus = db.prepare("SELECT status as name, COUNT(*) as count FROM pathology_samples WHERE tenantId = ? GROUP BY status").all(tid);
      const reportsByStatus = db.prepare("SELECT status as name, COUNT(*) as count FROM pathology_reports WHERE tenantId = ? GROUP BY status").all(tid);
      const reportsByFlag = db.prepare("SELECT flag as name, COUNT(*) as count FROM pathology_reports WHERE tenantId = ? GROUP BY flag").all(tid);

      sendResponse(res, json({
        totalTests,
        totalPatients,
        totalSamples,
        pendingSamples,
        completedReports,
        criticalReports,
        equipmentStatus,
        reagentAlerts,
        recentSamples,
        testCategoryBreakdown,
        samplesByStatus,
        reportsByStatus,
        reportsByFlag,
      }));
      return;
    }

    sendResponse(res, json({ error: "Not found", path }, 404));
  } catch (err: any) {
    console.error("[pathology-service] Error:", err);
    sendResponse(res, json({ error: err.message }, 500));
  }
});

server.listen(PORT, () => {
  console.log(`[pathology-service] OryxOS Pathology Lab microservice running on port ${PORT}`);
  console.log(`[pathology-service] Database: ${DB_PATH}`);
});

process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
