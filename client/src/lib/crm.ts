/**
 * CRM data model, seed data and helpers.
 * Everything lives in localStorage so the demo keeps working after a reload.
 */

export type Status = "Active" | "Inactive" | "Lead";
export type Stage = "Hot" | "Warm" | "Cold" | "Won" | "Lost";

export interface Contact {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  value: number;
  status: Status;
  note?: string;
}

export interface Deal {
  id: string;
  title: string;
  contactId: string;
  value: number;
  stage: Stage;
  closeDate: string;
}

export interface Meeting {
  id: string;
  title: string;
  contactId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  kind: "call" | "meeting" | "email";
}

export interface Campaign {
  id: string;
  name: string;
  channel: string;
  status: "Active" | "Paused" | "Draft";
  sent: number;
  opened: number;
  replied: number;
  budget: number;
}

export interface Message {
  id: string;
  contactId: string;
  dir: "in" | "out";
  text: string;
  at: string; // ISO
}

export interface CrmState {
  contacts: Contact[];
  deals: Deal[];
  meetings: Meeting[];
  campaigns: Campaign[];
  messages: Message[];
}

export const STAGES: Stage[] = ["Hot", "Warm", "Cold", "Won", "Lost"];
export const STATUSES: Status[] = ["Active", "Lead", "Inactive"];

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const money = (n: number) =>
  n >= 1000 ? `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}K` : `$${n}`;

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

export function seedState(): CrmState {
  const contacts: Contact[] = [
    { id: "c1", name: "Sarah Johnson", company: "TechCorp Inc.", phone: "+1 (555) 123-4567", email: "sarah@techcorp.io", value: 12500, status: "Active" },
    { id: "c2", name: "Michael Chen", company: "StartupHub", phone: "+1 (555) 987-6543", email: "m.chen@startuphub.dev", value: 8200, status: "Inactive" },
    { id: "c3", name: "Anna Petrova", company: "Nexus Ltd.", phone: "+1 (555) 246-8101", email: "anna@nexusltd.com", value: 21000, status: "Active" },
    { id: "c4", name: "James Rivera", company: "BlueSky Co.", phone: "+1 (555) 321-7654", email: "james@bluesky.co", value: 5400, status: "Active" },
    { id: "c5", name: "Fatima Zahra", company: "Atlas Digital", phone: "+49 241 555 0192", email: "f.zahra@atlasdigital.de", value: 17800, status: "Lead" },
    { id: "c6", name: "Tom Becker", company: "Rheinwerk GmbH", phone: "+49 241 555 7734", email: "t.becker@rheinwerk.de", value: 9600, status: "Active" },
    { id: "c7", name: "Lena Hoffmann", company: "Nordlicht AG", phone: "+49 30 555 4412", email: "l.hoffmann@nordlicht.ag", value: 33000, status: "Lead" },
    { id: "c8", name: "Omar Haddad", company: "Cedar Systems", phone: "+1 (555) 664-2210", email: "omar@cedarsys.com", value: 4300, status: "Inactive" },
  ];

  const deals: Deal[] = [
    { id: "d1", title: "Enterprise licence renewal", contactId: "c1", value: 12500, stage: "Hot", closeDate: day(6) },
    { id: "d2", title: "Onboarding package", contactId: "c3", value: 21000, stage: "Hot", closeDate: day(11) },
    { id: "d3", title: "Analytics add-on", contactId: "c6", value: 9600, stage: "Warm", closeDate: day(18) },
    { id: "d4", title: "Platform migration", contactId: "c7", value: 33000, stage: "Warm", closeDate: day(24) },
    { id: "d5", title: "Pilot programme", contactId: "c5", value: 17800, stage: "Cold", closeDate: day(41) },
    { id: "d6", title: "Support retainer", contactId: "c4", value: 5400, stage: "Won", closeDate: day(-9) },
    { id: "d7", title: "Seat expansion", contactId: "c2", value: 8200, stage: "Lost", closeDate: day(-21) },
  ];

  const meetings: Meeting[] = [
    { id: "m1", title: "Renewal walkthrough", contactId: "c1", date: day(0), time: "10:00", kind: "call" },
    { id: "m2", title: "Demo: analytics add-on", contactId: "c6", date: day(1), time: "14:30", kind: "meeting" },
    { id: "m3", title: "Contract follow-up", contactId: "c3", date: day(2), time: "09:15", kind: "email" },
    { id: "m4", title: "Migration scoping", contactId: "c7", date: day(3), time: "16:00", kind: "meeting" },
    { id: "m5", title: "Quarterly review", contactId: "c4", date: day(6), time: "11:00", kind: "call" },
  ];

  const campaigns: Campaign[] = [
    { id: "k1", name: "Q4 product launch", channel: "Email", status: "Active", sent: 4800, opened: 2210, replied: 318, budget: 2500 },
    { id: "k2", name: "Renewal reminder", channel: "Email", status: "Active", sent: 1200, opened: 860, replied: 204, budget: 400 },
    { id: "k3", name: "LinkedIn retargeting", channel: "LinkedIn", status: "Paused", sent: 0, opened: 0, replied: 0, budget: 1800 },
    { id: "k4", name: "Webinar invite", channel: "Email", status: "Draft", sent: 0, opened: 0, replied: 0, budget: 600 },
  ];

  const messages: Message[] = [
    { id: "n1", contactId: "c1", dir: "in", text: "Thanks for the walkthrough, the board approved the renewal.", at: new Date(Date.now() - 3600e3).toISOString() },
    { id: "n2", contactId: "c1", dir: "out", text: "Great news. I'll send the paperwork today.", at: new Date(Date.now() - 3000e3).toISOString() },
    { id: "n3", contactId: "c6", dir: "in", text: "Can we push the demo to 14:30?", at: new Date(Date.now() - 86400e3).toISOString() },
    { id: "n4", contactId: "c7", dir: "in", text: "Our CTO wants the migration plan before Friday.", at: new Date(Date.now() - 2 * 86400e3).toISOString() },
  ];

  return { contacts, deals, meetings, campaigns, messages };
}

const KEY = "crm-pro.state.v1";

export function loadState(): CrmState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw) as Partial<CrmState>;
    const seed = seedState();
    return {
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : seed.contacts,
      deals: Array.isArray(parsed.deals) ? parsed.deals : seed.deals,
      meetings: Array.isArray(parsed.meetings) ? parsed.meetings : seed.meetings,
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : seed.campaigns,
      messages: Array.isArray(parsed.messages) ? parsed.messages : seed.messages,
    };
  } catch {
    return seedState();
  }
}

export function saveState(state: CrmState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked — the session still works */
  }
}

export function resetState() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  return seedState();
}

/* ---------- derived numbers ---------- */

export const totalPipeline = (deals: Deal[]) =>
  deals.filter((d) => d.stage === "Hot" || d.stage === "Warm" || d.stage === "Cold")
    .reduce((sum, d) => sum + d.value, 0);

export const wonRevenue = (deals: Deal[]) =>
  deals.filter((d) => d.stage === "Won").reduce((sum, d) => sum + d.value, 0);

export const stageTotals = (deals: Deal[]) =>
  STAGES.map((stage) => ({
    stage,
    count: deals.filter((d) => d.stage === stage).length,
    value: deals.filter((d) => d.stage === stage).reduce((s, d) => s + d.value, 0),
  }));

export function monthlySeries(deals: Deal[]) {
  const months = ["Aug", "Sep", "Oct", "Nov", "Dec"];
  const base = [61, 66, 71, 78, 85];
  return months.map((m, i) => ({
    month: m,
    revenue: base[i] + Math.round(wonRevenue(deals) / 1000),
  }));
}

/* ---------- CSV export ---------- */

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => escape(r[c])).join(","))].join("\n");
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  const csv = toCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const contactName = (contacts: Contact[], id: string) =>
  contacts.find((c) => c.id === id)?.name ?? "Unknown";

export const formatDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};

export const relativeTime = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
};
