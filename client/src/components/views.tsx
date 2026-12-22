import { useMemo, useState } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from "recharts";
import {
  Users, DollarSign, Calendar, Activity, Plus, Trash2, Pencil, ArrowLeft, ArrowRight,
  Download, Send, Mail, Phone, Target, TrendingUp, Check,
} from "lucide-react";
import {
  CrmState, Contact, Deal, Stage, Campaign, STAGES, STATUSES,
  money, initials, totalPipeline, wonRevenue, stageTotals, monthlySeries,
  contactName, formatDate, relativeTime, downloadCsv, uid,
} from "@/lib/crm";
import { Card, Btn, Badge, Field, Modal, Progress, Empty, SectionTitle, T, slug, inputStyle } from "@/components/ui-kit";

export interface CrmApi {
  state: CrmState;
  search: string;
  toast: (msg: string) => void;
  addContact: (c: Omit<Contact, "id">) => void;
  updateContact: (id: string, patch: Partial<Contact>) => void;
  removeContact: (id: string) => void;
  addDeal: (d: Omit<Deal, "id">) => void;
  setDealStage: (id: string, stage: Stage) => void;
  addMeeting: (m: { title: string; contactId: string; date: string; time: string; kind: "call" | "meeting" | "email" }) => void;
  addMessage: (contactId: string, text: string) => void;
  setCampaignStatus: (id: string, status: Campaign["status"]) => void;
  openAddContact: () => void;
}

const statusTone = (s: Contact["status"]): "green" | "blue" | "amber" =>
  s === "Active" ? "green" : s === "Lead" ? "blue" : "amber";
const stageTone = (s: Stage): "green" | "red" | "amber" | "blue" =>
  s === "Won" ? "green" : s === "Lost" ? "red" : s === "Hot" ? "red" : s === "Warm" ? "amber" : "blue";

/* ---------------- shared bits ---------------- */

function StatCard({ icon: Icon, label, value, change, data, color }: {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string; value: string; change: string; data: { v: number }[]; color: string;
}) {
  const id = `spark-${slug(label)}`;
  return (
    <div style={{ background: T.card, border: T.border, borderRadius: 16, padding: "18px 18px 0", display: "flex", flexDirection: "column", gap: 4, overflow: "hidden", flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <span style={{ fontSize: 11.5, color: T.muted, letterSpacing: 0.8, textTransform: "uppercase" }}>{label}</span>
        <div style={{ background: `${color}22`, borderRadius: 8, padding: 6, display: "flex" }}>
          <Icon size={15} color={color} />
        </div>
      </div>
      <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.8 }}>{value}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <span style={{ fontSize: 12, color: T.green, fontWeight: 700 }}>{change}</span>
        <span style={{ fontSize: 11, color: T.faint }}>vs last month</span>
      </div>
      <div style={{ height: 52, margin: "6px -18px 0" }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#${id})`} dot={false} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function ContactForm({ onSubmit, initial }: { onSubmit: (c: Omit<Contact, "id">) => void; initial?: Contact }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [company, setCompany] = useState(initial?.company ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [value, setValue] = useState(String(initial?.value ?? ""));
  const [status, setStatus] = useState<Contact["status"]>(initial?.status ?? "Lead");
  const valid = name.trim().length > 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSubmit({ name: name.trim(), company: company.trim() || "—", phone: phone.trim(), email: email.trim(), value: Number(value) || 0, status });
      }}
    >
      <Field label="Name"><input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" required /></Field>
      <Field label="Company"><input style={inputStyle} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme GmbH" /></Field>
      <div style={{ display: "flex", gap: 10 }}>
        <div style={{ flex: 1 }}><Field label="Phone"><input style={inputStyle} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+49 …" /></Field></div>
        <div style={{ flex: 1 }}><Field label="Value (USD)"><input style={inputStyle} value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" placeholder="12000" /></Field></div>
      </div>
      <Field label="Email"><input style={inputStyle} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jane@acme.com" type="email" /></Field>
      <Field label="Status">
        <select style={inputStyle} value={status} onChange={(e) => setStatus(e.target.value as Contact["status"])}>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </Field>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
        <Btn type="submit" variant="primary" disabled={!valid} icon={Check}>{initial ? "Save changes" : "Add contact"}</Btn>
      </div>
    </form>
  );
}

/* ---------------- dashboard ---------------- */

export function DashboardView({ api }: { api: CrmApi }) {
  const { state } = api;
  const pipeline = totalPipeline(state.deals);
  const won = wonRevenue(state.deals);
  const upcoming = [...state.meetings].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 3);
  const topContacts = [...state.contacts].sort((a, b) => b.value - a.value).slice(0, 4);
  const stage = stageTotals(state.deals);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
        <StatCard icon={Users} label="Total Contacts" value={String(state.contacts.length)} change="+12%" color={T.blue} data={[{ v: 2100 }, { v: 2200 }, { v: 2350 }, { v: 2280 }, { v: 2500 }, { v: 2650 }, { v: 2847 }]} />
        <StatCard icon={Activity} label="Active Deals" value={String(state.deals.filter((d) => !["Won", "Lost"].includes(d.stage)).length)} change="+8%" color={T.purple} data={[{ v: 120 }, { v: 130 }, { v: 125 }, { v: 140 }, { v: 148 }, { v: 152 }, { v: 156 }]} />
        <StatCard icon={DollarSign} label="Pipeline" value={money(pipeline)} change="+23%" color={T.green} data={[{ v: 60 }, { v: 65 }, { v: 70 }, { v: 72 }, { v: 78 }, { v: 84 }, { v: 89 }]} />
        <StatCard icon={Calendar} label="Meetings" value={String(state.meetings.length)} change="+5%" color={T.accent} data={[{ v: 18 }, { v: 20 }, { v: 17 }, { v: 22 }, { v: 21 }, { v: 23 }, { v: 24 }]} />
      </div>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "stretch" }}>
        <Card
          style={{ flex: "1.4 1 320px" }}
          title={<>Recent Contacts <span style={{ fontSize: 13 }}>👥</span></>}
          action={<Btn icon={Users} onClick={() => api.toast("Open Contacts to manage the full list")}>View all</Btn>}
        >
          {topContacts.length === 0 && <Empty>No contacts yet</Empty>}
          {topContacts.map((c) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg,rgba(245,158,11,0.3),rgba(239,68,68,0.3))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: T.accent, flexShrink: 0 }}>{initials(c.name)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{c.name}</div>
                <div style={{ fontSize: 11, color: T.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.company} · {c.phone || "no phone"}</div>
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: T.green }}>{money(c.value)}</div>
              <Badge tone={statusTone(c.status)}>{c.status}</Badge>
            </div>
          ))}
        </Card>

        <Card style={{ flex: "1 1 280px" }} title={<>Sales Target <span style={{ fontSize: 13 }}>🎯</span></>}>
          {[
            { label: "Monthly Target", target: 125000, achieved: won, tone: "linear-gradient(90deg,#4ade80,#22d3ee)" },
            { label: "Quarterly Target", target: 375000, achieved: won * 2, tone: T.gradient },
          ].map((t) => {
            const pct = Math.round((t.achieved / t.target) * 100);
            return (
              <div key={t.label} style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 13, color: "rgba(255,255,255,0.55)" }}>{t.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{money(t.target)}</span>
                </div>
                <Progress value={pct} tone={t.tone} />
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                  <span style={{ fontSize: 12, color: T.green, fontWeight: 600 }}>{money(t.achieved)} achieved</span>
                  <span style={{ fontSize: 12, color: T.faint }}>{pct}%</span>
                </div>
              </div>
            );
          })}
          <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: 14 }}>
            <div style={{ fontSize: 12, color: T.muted, marginBottom: 10 }}>Pipeline by stage</div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              {stage.filter((s) => ["Hot", "Warm", "Cold"].includes(s.stage)).map((s) => (
                <div key={s.stage} style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: s.stage === "Hot" ? "#ef4444" : s.stage === "Warm" ? T.accent : T.blue }}>{money(s.value)}</div>
                  <div style={{ fontSize: 11, color: T.faint, marginTop: 2 }}>{s.stage} ({s.count})</div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card style={{ flex: "1 1 240px" }} title="Next up">
          {upcoming.length === 0 && <Empty>Nothing scheduled</Empty>}
          {upcoming.map((m) => (
            <div key={m.id} style={{ display: "flex", gap: 10, padding: "9px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              <div style={{ fontSize: 11, color: T.accent, fontWeight: 700, minWidth: 62 }}>{formatDate(m.date).slice(0, 6)}</div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.title}</div>
                <div style={{ fontSize: 11, color: T.muted }}>{m.time} · {contactName(state.contacts, m.contactId)}</div>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

/* ---------------- contacts ---------------- */

export function ContactsView({ api }: { api: CrmApi }) {
  const [editing, setEditing] = useState<Contact | null>(null);
  const [statusFilter, setStatusFilter] = useState<"All" | Contact["status"]>("All");

  const rows = useMemo(() => {
    const q = api.search.trim().toLowerCase();
    return api.state.contacts.filter((c) => {
      if (statusFilter !== "All" && c.status !== statusFilter) return false;
      if (!q) return true;
      return [c.name, c.company, c.email, c.phone].some((v) => v.toLowerCase().includes(q));
    });
  }, [api.state.contacts, api.search, statusFilter]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        {(["All", ...STATUSES] as const).map((s) => (
          <Btn key={s} onClick={() => setStatusFilter(s)} variant={statusFilter === s ? "primary" : "ghost"}>{s}</Btn>
        ))}
        <div style={{ flex: 1 }} />
        <Btn icon={Download} onClick={() => {
          downloadCsv("contacts.csv", rows.map((c) => ({ name: c.name, company: c.company, email: c.email, phone: c.phone, value: c.value, status: c.status })));
          api.toast(`Exported ${rows.length} contacts`);
        }}>Export CSV</Btn>
        <Btn icon={Plus} variant="primary" onClick={() => api.openAddContact()}>Add Contact</Btn>
      </div>

      <Card padding={0}>
        <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1.4fr 0.8fr 0.7fr auto", gap: 10, padding: "12px 18px", fontSize: 10.5, letterSpacing: 1, textTransform: "uppercase", color: T.faint, borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <span>Contact</span><span>Company</span><span>Value</span><span>Status</span><span />
        </div>
        {rows.length === 0 && <Empty>No contacts match this filter</Empty>}
        {rows.map((c) => (
          <div key={c.id} style={{ display: "grid", gridTemplateColumns: "1.6fr 1.4fr 0.8fr 0.7fr auto", gap: 10, padding: "12px 18px", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(245,158,11,0.18)", color: T.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{initials(c.name)}</div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</div>
                <div style={{ fontSize: 11, color: T.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.email || "—"}</div>
              </div>
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.company}</div>
              <div style={{ fontSize: 11, color: T.muted }}>{c.phone || "—"}</div>
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: T.green }}>{money(c.value)}</div>
            <div><Badge tone={statusTone(c.status)}>{c.status}</Badge></div>
            <div style={{ display: "flex", gap: 4 }}>
              <Btn variant="bare" icon={Pencil} title="Edit" onClick={() => setEditing(c)} />
              <Btn variant="bare" icon={Trash2} title="Delete" onClick={() => { api.removeContact(c.id); api.toast(`${c.name} removed`); }} />
            </div>
          </div>
        ))}
      </Card>

      <Modal open={!!editing} title="Edit contact" onClose={() => setEditing(null)}>
        {editing && (
          <ContactForm
            initial={editing}
            onSubmit={(patch) => { api.updateContact(editing.id, patch); setEditing(null); api.toast("Contact updated"); }}
          />
        )}
      </Modal>
    </div>
  );
}

/* ---------------- analytics ---------------- */

export function AnalyticsView({ api }: { api: CrmApi }) {
  const series = monthlySeries(api.state.deals);
  const stage = stageTotals(api.state.deals);
  const won = api.state.deals.filter((d) => d.stage === "Won").length;
  const closed = api.state.deals.filter((d) => ["Won", "Lost"].includes(d.stage)).length;
  const winRate = closed ? Math.round((won / closed) * 100) : 0;
  const avg = api.state.deals.length ? Math.round(api.state.deals.reduce((s, d) => s + d.value, 0) / api.state.deals.length) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
        {[
          { label: "Win rate", value: `${winRate}%`, icon: Target, color: T.green },
          { label: "Avg deal size", value: money(avg), icon: DollarSign, color: T.blue },
          { label: "Open pipeline", value: money(totalPipeline(api.state.deals)), icon: TrendingUp, color: T.accent },
          { label: "Won revenue", value: money(wonRevenue(api.state.deals)), icon: Check, color: T.purple },
        ].map((k) => (
          <Card key={k.label} style={{ flex: "1 1 160px" }} padding={16}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11.5, color: T.muted, textTransform: "uppercase", letterSpacing: 0.8 }}>{k.label}</span>
              <k.icon size={15} color={k.color} />
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 8 }}>{k.value}</div>
          </Card>
        ))}
      </div>

      <Card title="Revenue trend">
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="rev-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={T.green} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={T.green} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: T.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: T.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#1a1a2e", border: "none", borderRadius: 8, fontSize: 12, color: "#fff" }} formatter={(v) => [`$${v}K`, "Revenue"]} />
              <Area type="monotone" dataKey="revenue" stroke={T.green} strokeWidth={2} fill="url(#rev-grad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Deals by stage">
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stage.map((s) => ({ stage: s.stage, value: Math.round(s.value / 1000), count: s.count }))} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="stage" tick={{ fill: T.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: T.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#1a1a2e", border: "none", borderRadius: 8, fontSize: 12, color: "#fff" }} formatter={(v) => [`$${v}K`, "Value"]} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {stage.map((s) => (
                  <Cell key={s.stage} fill={s.stage === "Won" ? T.green : s.stage === "Lost" ? "#ef4444" : s.stage === "Hot" ? "#f97316" : s.stage === "Warm" ? T.accent : T.blue} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

/* ---------------- pipeline ---------------- */

export function PipelineView({ api }: { api: CrmApi }) {
  const [adding, setAdding] = useState(false);
  const columns: Stage[] = ["Hot", "Warm", "Cold"];
  const move = (deal: Deal, dir: -1 | 1) => {
    const order: Stage[] = ["Hot", "Warm", "Cold", "Won"];
    const i = order.indexOf(deal.stage);
    const next = order[Math.max(0, Math.min(order.length - 1, i + dir))];
    if (next !== deal.stage) { api.setDealStage(deal.id, next); api.toast(`${deal.title} → ${next}`); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", gap: 8 }}>
        <div style={{ flex: 1 }} />
        <Btn icon={Plus} variant="primary" onClick={() => setAdding(true)}>Add deal</Btn>
      </div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
        {columns.map((stage) => {
          const deals = api.state.deals.filter((d) => d.stage === stage);
          return (
            <Card key={stage} style={{ flex: "1 1 240px" }} title={<span style={{ display: "flex", alignItems: "center", gap: 8 }}>{stage}<Badge tone={stageTone(stage)}>{deals.length}</Badge></span>}>
              <div style={{ fontSize: 11.5, color: T.muted, marginBottom: 12 }}>{money(deals.reduce((s, d) => s + d.value, 0))} in play</div>
              {deals.length === 0 && <Empty>Empty</Empty>}
              {deals.map((d) => (
                <div key={d.id} style={{ background: T.cardStrong, borderRadius: 12, padding: 12, marginBottom: 8 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 3 }}>{d.title}</div>
                  <div style={{ fontSize: 11, color: T.muted }}>{contactName(api.state.contacts, d.contactId)} · {formatDate(d.closeDate)}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: T.green }}>{money(d.value)}</span>
                    <span style={{ display: "flex", gap: 2 }}>
                      <Btn variant="bare" icon={ArrowLeft} title="Move back" onClick={() => move(d, -1)} />
                      <Btn variant="bare" icon={ArrowRight} title="Move forward" onClick={() => move(d, 1)} />
                    </span>
                  </div>
                </div>
              ))}
            </Card>
          );
        })}
        <Card style={{ flex: "1 1 200px" }} title="Closed">
          {STAGES.filter((s) => s === "Won" || s === "Lost").map((s) => {
            const deals = api.state.deals.filter((d) => d.stage === s);
            return (
              <div key={s} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}><Badge tone={stageTone(s)}>{s}</Badge></span>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{money(deals.reduce((a, d) => a + d.value, 0))}</span>
              </div>
            );
          })}
        </Card>
      </div>

      <Modal open={adding} title="Add deal" onClose={() => setAdding(false)}>
        <DealForm contacts={api.state.contacts} onSubmit={(d) => { api.addDeal(d); setAdding(false); api.toast("Deal added"); }} />
      </Modal>
    </div>
  );
}

function DealForm({ contacts, onSubmit }: { contacts: Contact[]; onSubmit: (d: Omit<Deal, "id">) => void }) {
  const [title, setTitle] = useState("");
  const [contactId, setContactId] = useState(contacts[0]?.id ?? "");
  const [value, setValue] = useState("");
  const [stage, setStage] = useState<Stage>("Hot");
  const [closeDate, setCloseDate] = useState(new Date(Date.now() + 14 * 86400e3).toISOString().slice(0, 10));

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!title.trim() || !contactId) return; onSubmit({ title: title.trim(), contactId, value: Number(value) || 0, stage, closeDate }); }}>
      <Field label="Deal"><input style={inputStyle} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enterprise renewal" required /></Field>
      <Field label="Contact">
        <select style={inputStyle} value={contactId} onChange={(e) => setContactId(e.target.value)}>
          {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <div style={{ display: "flex", gap: 10 }}>
        <div style={{ flex: 1 }}><Field label="Value (USD)"><input style={inputStyle} value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" placeholder="15000" /></Field></div>
        <div style={{ flex: 1 }}><Field label="Stage">
          <select style={inputStyle} value={stage} onChange={(e) => setStage(e.target.value as Stage)}>
            {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field></div>
      </div>
      <Field label="Close date"><input style={inputStyle} type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} /></Field>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
        <Btn type="submit" variant="primary" icon={Check} disabled={!title.trim()}>Add deal</Btn>
      </div>
    </form>
  );
}

/* ---------------- deals ---------------- */

export function DealsView({ api }: { api: CrmApi }) {
  return (
    <Card padding={0} title={<span style={{ padding: "0 18px" }}>All deals</span>}>
      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1.2fr 0.8fr 0.9fr 0.9fr", gap: 10, padding: "12px 18px", fontSize: 10.5, letterSpacing: 1, textTransform: "uppercase", color: T.faint, borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <span>Deal</span><span>Contact</span><span>Value</span><span>Stage</span><span>Close date</span>
      </div>
      {api.state.deals.length === 0 && <Empty>No deals yet</Empty>}
      {api.state.deals.map((d) => (
        <div key={d.id} style={{ display: "grid", gridTemplateColumns: "1.6fr 1.2fr 0.8fr 0.9fr 0.9fr", gap: 10, padding: "12px 18px", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
          <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.title}</span>
          <span style={{ fontSize: 12.5, color: T.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{contactName(api.state.contacts, d.contactId)}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: T.green }}>{money(d.value)}</span>
          <span>
            <select
              aria-label={`Stage for ${d.title}`}
              value={d.stage}
              onChange={(e) => { api.setDealStage(d.id, e.target.value as Stage); api.toast(`${d.title} → ${e.target.value}`); }}
              style={{ ...inputStyle, padding: "5px 8px", fontSize: 11.5 }}
            >
              {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </span>
          <span style={{ fontSize: 12, color: T.muted }}>{formatDate(d.closeDate)}</span>
        </div>
      ))}
    </Card>
  );
}

/* ---------------- calendar ---------------- */

export function CalendarView({ api }: { api: CrmApi }) {
  const [adding, setAdding] = useState(false);
  const groups = useMemo(() => {
    const map = new Map<string, typeof api.state.meetings>();
    [...api.state.meetings]
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .forEach((m) => {
        const list = map.get(m.date) ?? [];
        list.push(m);
        map.set(m.date, list);
      });
    return Array.from(map.entries());
  }, [api.state.meetings]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex" }}>
        <div style={{ flex: 1 }} />
        <Btn icon={Plus} variant="primary" onClick={() => setAdding(true)}>Schedule</Btn>
      </div>
      {groups.length === 0 && <Card><Empty>Nothing scheduled</Empty></Card>}
      {groups.map(([date, items]) => (
        <Card key={date} title={formatDate(date)}>
          {items.map((m) => (
            <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.accent, minWidth: 46 }}>{m.time}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{m.title}</div>
                <div style={{ fontSize: 11, color: T.muted }}>{contactName(api.state.contacts, m.contactId)}</div>
              </div>
              <Badge tone={m.kind === "call" ? "blue" : m.kind === "meeting" ? "amber" : "neutral"}>{m.kind}</Badge>
            </div>
          ))}
        </Card>
      ))}

      <Modal open={adding} title="Schedule" onClose={() => setAdding(false)}>
        <MeetingForm contacts={api.state.contacts} onSubmit={(m) => { api.addMeeting(m); setAdding(false); api.toast("Scheduled"); }} />
      </Modal>
    </div>
  );
}

function MeetingForm({ contacts, onSubmit }: { contacts: Contact[]; onSubmit: (m: { title: string; contactId: string; date: string; time: string; kind: "call" | "meeting" | "email" }) => void }) {
  const [title, setTitle] = useState("");
  const [contactId, setContactId] = useState(contacts[0]?.id ?? "");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("10:00");
  const [kind, setKind] = useState<"call" | "meeting" | "email">("call");

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!title.trim() || !contactId) return; onSubmit({ title: title.trim(), contactId, date, time, kind }); }}>
      <Field label="Title"><input style={inputStyle} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Discovery call" required /></Field>
      <Field label="Contact">
        <select style={inputStyle} value={contactId} onChange={(e) => setContactId(e.target.value)}>
          {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <div style={{ display: "flex", gap: 10 }}>
        <div style={{ flex: 1 }}><Field label="Date"><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>
        <div style={{ flex: 1 }}><Field label="Time"><input style={inputStyle} type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field></div>
      </div>
      <Field label="Type">
        <select style={inputStyle} value={kind} onChange={(e) => setKind(e.target.value as "call" | "meeting" | "email")}>
          <option value="call">Call</option><option value="meeting">Meeting</option><option value="email">Email</option>
        </select>
      </Field>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
        <Btn type="submit" variant="primary" icon={Check} disabled={!title.trim()}>Schedule</Btn>
      </div>
    </form>
  );
}

/* ---------------- campaigns ---------------- */

export function CampaignsView({ api }: { api: CrmApi }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {api.state.campaigns.length === 0 && <Card><Empty>No campaigns</Empty></Card>}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
        {api.state.campaigns.map((c) => {
          const openRate = c.sent ? Math.round((c.opened / c.sent) * 100) : 0;
          const replyRate = c.sent ? Math.round((c.replied / c.sent) * 100) : 0;
          return (
            <Card key={c.id} style={{ flex: "1 1 280px" }} title={<span style={{ display: "flex", alignItems: "center", gap: 8 }}>{c.name}<Badge tone={c.status === "Active" ? "green" : c.status === "Paused" ? "amber" : "neutral"}>{c.status}</Badge></span>}>
              <div style={{ fontSize: 11.5, color: T.muted, marginBottom: 14 }}>{c.channel} · budget {money(c.budget)}</div>
              {[
                { label: "Sent", value: c.sent, pct: 100, tone: T.blue },
                { label: "Opened", value: c.opened, pct: openRate, tone: T.green },
                { label: "Replied", value: c.replied, pct: replyRate, tone: T.accent },
              ].map((row) => (
                <div key={row.label} style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
                    <span style={{ color: T.muted }}>{row.label}</span>
                    <span style={{ fontWeight: 600 }}>{row.value.toLocaleString()} · {row.pct}%</span>
                  </div>
                  <Progress value={row.pct} tone={row.tone} />
                </div>
              ))}
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                {c.status === "Active" ? (
                  <Btn onClick={() => { api.setCampaignStatus(c.id, "Paused"); api.toast(`${c.name} paused`); }}>Pause</Btn>
                ) : (
                  <Btn variant="primary" onClick={() => { api.setCampaignStatus(c.id, "Active"); api.toast(`${c.name} activated`); }}>Activate</Btn>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- reports ---------------- */

export function ReportsView({ api }: { api: CrmApi }) {
  const series = monthlySeries(api.state.deals);
  const stage = stageTotals(api.state.deals);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Btn icon={Download} onClick={() => {
          downloadCsv("contacts.csv", api.state.contacts.map((c) => ({ name: c.name, company: c.company, email: c.email, phone: c.phone, value: c.value, status: c.status })));
          api.toast("contacts.csv downloaded");
        }}>Contacts CSV</Btn>
        <Btn icon={Download} onClick={() => {
          downloadCsv("deals.csv", api.state.deals.map((d) => ({ title: d.title, contact: contactName(api.state.contacts, d.contactId), value: d.value, stage: d.stage, closeDate: d.closeDate })));
          api.toast("deals.csv downloaded");
        }}>Deals CSV</Btn>
        <Btn icon={Download} onClick={() => {
          downloadCsv("pipeline.csv", stage.map((s) => ({ stage: s.stage, count: s.count, value: s.value })));
          api.toast("pipeline.csv downloaded");
        }}>Pipeline CSV</Btn>
      </div>

      <Card title="Monthly revenue" padding={0}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", padding: "12px 18px", fontSize: 10.5, letterSpacing: 1, textTransform: "uppercase", color: T.faint, borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <span>Month</span><span style={{ textAlign: "right" }}>Revenue</span>
        </div>
        {series.map((r) => (
          <div key={r.month} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", padding: "11px 18px", borderBottom: "1px solid rgba(255,255,255,0.04)", fontSize: 13 }}>
            <span>{r.month}</span><span style={{ textAlign: "right", fontWeight: 700, color: T.green }}>${r.revenue}K</span>
          </div>
        ))}
      </Card>

      <Card title="Pipeline by stage" padding={0}>
        {stage.map((s) => (
          <div key={s.stage} style={{ display: "grid", gridTemplateColumns: "1fr 0.6fr 1fr", padding: "11px 18px", borderBottom: "1px solid rgba(255,255,255,0.04)", fontSize: 13, alignItems: "center" }}>
            <span><Badge tone={stageTone(s.stage)}>{s.stage}</Badge></span>
            <span style={{ color: T.muted }}>{s.count} deals</span>
            <span style={{ textAlign: "right", fontWeight: 700 }}>{money(s.value)}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ---------------- messages ---------------- */

export function MessagesView({ api }: { api: CrmApi }) {
  const threads = useMemo(() => {
    return api.state.contacts
      .map((c) => {
        const msgs = api.state.messages.filter((m) => m.contactId === c.id).sort((a, b) => a.at.localeCompare(b.at));
        return { contact: c, msgs, last: msgs[msgs.length - 1] };
      })
      .filter((t) => t.msgs.length > 0)
      .sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? ""));
  }, [api.state.contacts, api.state.messages]);

  const [activeId, setActiveId] = useState(threads[0]?.contact.id ?? "");
  const [draft, setDraft] = useState("");
  const active = threads.find((t) => t.contact.id === activeId) ?? threads[0];

  return (
    <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
      <Card style={{ flex: "0 1 280px", padding: 0 }} >
        <div style={{ padding: "14px 16px", fontSize: 11, letterSpacing: 1, textTransform: "uppercase", color: T.faint, borderBottom: "1px solid rgba(255,255,255,0.06)" }}>Conversations</div>
        {threads.length === 0 && <Empty>No messages yet</Empty>}
        {threads.map((t) => (
          <button
            key={t.contact.id}
            onClick={() => setActiveId(t.contact.id)}
            style={{ width: "100%", textAlign: "left", display: "flex", gap: 10, alignItems: "center", padding: "12px 16px", background: t.contact.id === activeId ? "rgba(245,158,11,0.1)" : "transparent", border: "none", borderBottom: "1px solid rgba(255,255,255,0.04)", cursor: "pointer", color: "#fff" }}
          >
            <div style={{ width: 30, height: 30, borderRadius: "50%", background: "rgba(245,158,11,0.18)", color: T.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10.5, fontWeight: 700, flexShrink: 0 }}>{initials(t.contact.name)}</div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.contact.name}</div>
              <div style={{ fontSize: 11, color: T.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.last?.text}</div>
            </div>
            <span style={{ fontSize: 10, color: T.faint }}>{t.last ? relativeTime(t.last.at) : ""}</span>
          </button>
        ))}
      </Card>

      <Card style={{ flex: "1 1 340px", display: "flex", flexDirection: "column", minHeight: 380 }} title={active ? active.contact.name : "No conversation"}>
        {!active && <Empty>Pick a conversation</Empty>}
        {active && (
          <>
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, paddingRight: 4 }}>
              {active.msgs.map((m) => (
                <div key={m.id} style={{ display: "flex", justifyContent: m.dir === "out" ? "flex-end" : "flex-start" }}>
                  <div style={{ maxWidth: "80%", padding: "8px 12px", borderRadius: m.dir === "out" ? "12px 12px 2px 12px" : "12px 12px 12px 2px", background: m.dir === "out" ? T.gradient : "rgba(255,255,255,0.07)", fontSize: 12.5, lineHeight: 1.5 }}>
                    {m.text}
                    <div style={{ fontSize: 9.5, opacity: 0.6, marginTop: 3 }}>{relativeTime(m.at)}</div>
                  </div>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => { e.preventDefault(); if (!draft.trim()) return; api.addMessage(active.contact.id, draft.trim()); setDraft(""); }}
              style={{ display: "flex", gap: 8, marginTop: 12, borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: 12 }}
            >
              <input style={inputStyle} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Message ${active.contact.name.split(" ")[0]}…`} aria-label="Message" />
              <Btn type="submit" variant="primary" icon={Send} disabled={!draft.trim()} />
            </form>
          </>
        )}
      </Card>
    </div>
  );
}

/* ---------------- quick actions ---------------- */

export function QuickActionsCard({ api }: { api: CrmApi }) {
  const first = api.state.contacts[0];
  return (
    <div>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Quick Actions</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {[
          { icon: Phone, label: "Call contact", color: T.blue, run: () => first && api.toast(`Calling ${first.name} · ${first.phone || "no number"}`) },
          { icon: Mail, label: "Email contact", color: T.purple, run: () => first && api.toast(`Mail to ${first.email || "no address"}`) },
          { icon: Calendar, label: "Book meeting", color: T.accent, run: () => api.addMeeting({ title: "New meeting", contactId: first?.id ?? "", date: new Date().toISOString().slice(0, 10), time: "10:00", kind: "meeting" }) },
          { icon: Plus, label: "New contact", color: T.green, run: () => api.toast("Use Add Contact on the Contacts page") },
        ].map((a) => (
          <button key={a.label} onClick={a.run} style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 11px", borderRadius: 10, border: "none", background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.7)", cursor: "pointer", fontSize: 12, fontWeight: 500 }}>
            <a.icon size={14} color={a.color} />
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export const VIEWS: Record<string, (p: { api: CrmApi }) => React.ReactElement> = {
  dashboard: DashboardView,
  contacts: ContactsView,
  analytics: AnalyticsView,
  pipeline: PipelineView,
  deals: DealsView,
  calendar: CalendarView,
  campaigns: CampaignsView,
  reports: ReportsView,
  messages: MessagesView,
};

export const newId = uid;
