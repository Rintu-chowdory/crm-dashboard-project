import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Users, BarChart2, DollarSign, Calendar, Megaphone,
  FileText, Briefcase, MessageSquare, Search, Bell, Plus, Bot, RotateCcw,
} from "lucide-react";
import {
  Campaign, Contact, CrmState, Deal, Meeting, Stage,
  loadState, saveState, resetState, uid, totalPipeline, wonRevenue, money,
} from "@/lib/crm";
import { CrmApi, VIEWS, QuickActionsCard, ContactForm } from "@/components/views";
import { Modal, T } from "@/components/ui-kit";
import AiChat from "@/components/AiChat";

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, group: "main" },
  { id: "contacts", label: "Contacts", icon: Users, group: "main" },
  { id: "analytics", label: "Analytics", icon: BarChart2, group: "main" },
  { id: "pipeline", label: "Sales Pipeline", icon: DollarSign, group: "main" },
  { id: "calendar", label: "Calendar", icon: Calendar, group: "main" },
  { id: "campaigns", label: "Campaigns", icon: Megaphone, group: "tools" },
  { id: "reports", label: "Reports", icon: FileText, group: "tools" },
  { id: "deals", label: "Deals", icon: Briefcase, group: "tools" },
  { id: "messages", label: "Messages", icon: MessageSquare, group: "tools" },
];

const META: Record<string, { title: string; sub: string }> = {
  dashboard: { title: "Dashboard", sub: "Welcome back! Here's your CRM overview" },
  contacts: { title: "Contacts", sub: "Everyone in your pipeline and what they're worth" },
  analytics: { title: "Analytics", sub: "Revenue, stage distribution and win rate" },
  pipeline: { title: "Sales Pipeline", sub: "Move deals from hot to closed" },
  calendar: { title: "Calendar", sub: "Calls, meetings and follow-ups" },
  campaigns: { title: "Campaigns", sub: "Outbound performance by campaign" },
  reports: { title: "Reports", sub: "Review the numbers and export them" },
  deals: { title: "Deals", sub: "Every open and closed opportunity" },
  messages: { title: "Messages", sub: "Conversations with your contacts" },
};

export default function CRMDashboard() {
  const [state, setState] = useState<CrmState>(() => loadState());
  const [activeNav, setActiveNav] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [toasts, setToasts] = useState<{ id: string; msg: string }[]>([]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const toast = (msg: string) => {
    const id = uid();
    setToasts((t) => [...t, { id, msg }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  };

  const api: CrmApi = useMemo(
    () => ({
      state,
      search,
      toast,
      openAddContact: () => setAddOpen(true),
      addContact: (c: Omit<Contact, "id">) => setState((s) => ({ ...s, contacts: [{ ...c, id: uid() }, ...s.contacts] })),
      updateContact: (id: string, patch: Partial<Contact>) =>
        setState((s) => ({ ...s, contacts: s.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      removeContact: (id: string) =>
        setState((s) => ({
          ...s,
          contacts: s.contacts.filter((c) => c.id !== id),
          deals: s.deals.filter((d) => d.contactId !== id),
          meetings: s.meetings.filter((m) => m.contactId !== id),
          messages: s.messages.filter((m) => m.contactId !== id),
        })),
      addDeal: (d: Omit<Deal, "id">) => setState((s) => ({ ...s, deals: [{ ...d, id: uid() }, ...s.deals] })),
      setDealStage: (id: string, stage: Stage) =>
        setState((s) => ({ ...s, deals: s.deals.map((d) => (d.id === id ? { ...d, stage } : d)) })),
      addMeeting: (m: Omit<Meeting, "id">) => setState((s) => ({ ...s, meetings: [...s.meetings, { ...m, id: uid() }] })),
      addMessage: (contactId: string, text: string) =>
        setState((s) => ({
          ...s,
          messages: [...s.messages, { id: uid(), contactId, dir: "out", text, at: new Date().toISOString() }],
        })),
      setCampaignStatus: (id: string, status: Campaign["status"]) =>
        setState((s) => ({ ...s, campaigns: s.campaigns.map((c) => (c.id === id ? { ...c, status } : c)) })),
    }),
    [state, search],
  );

  const View = VIEWS[activeNav] ?? VIEWS.dashboard;
  const meta = META[activeNav] ?? META.dashboard;
  const unread = state.messages.filter((m) => m.dir === "in").length;

  const aiContext = useMemo(() => {
    const active = state.contacts.filter((c) => c.status === "Active").length;
    const leads = state.contacts.filter((c) => c.status === "Lead").length;
    const top = [...state.contacts].sort((a, b) => b.value - a.value).slice(0, 3)
      .map((c) => `${c.name} (${c.company}, ${money(c.value)}, ${c.status})`).join("; ");
    const openDeals = state.deals.filter((d) => !["Won", "Lost"].includes(d.stage))
      .map((d) => `${d.title} ${money(d.value)} [${d.stage}]`).join("; ");
    return [
      `Contacts: ${state.contacts.length} (${active} active, ${leads} leads).`,
      `Open pipeline: ${money(totalPipeline(state.deals))}. Won: ${money(wonRevenue(state.deals))}.`,
      `Top contacts: ${top}.`,
      `Open deals: ${openDeals}.`,
      `Upcoming meetings: ${state.meetings.length}.`,
    ].join(" ");
  }, [state]);

  return (
    <div className="shell">
      <style>{`
        @keyframes bounce { 0%,80%,100% { transform:scale(0.7); opacity:0.4; } 40% { transform:scale(1); opacity:1; } }
        @keyframes toast-in { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
      `}</style>

      {/* Sidebar */}
      <aside className="sidebar">
        <div style={{ marginBottom: 24, paddingLeft: 4 }}>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: -0.5 }}>CRM Pro</div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>Customer Management</div>
        </div>

        {(["main", "tools"] as const).map((group) => (
          <div key={group} style={{ marginBottom: 14 }}>
            <div className="nav-group">{group === "main" ? "Main menu" : "CRM tools"}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {NAV.filter((n) => n.group === group).map(({ icon: Icon, label, id }) => (
                <button
                  key={id}
                  className={`nav-btn${activeNav === id ? " active" : ""}`}
                  onClick={() => setActiveNav(id)}
                  aria-current={activeNav === id ? "page" : undefined}
                >
                  <Icon size={16} />
                  <span className="nav-label">{label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}

        <div style={{ flex: 1 }} />

        <div style={{ background: "linear-gradient(135deg,rgba(245,158,11,0.15),rgba(239,68,68,0.1))", borderRadius: 12, padding: 12, border: "1px solid rgba(245,158,11,0.2)" }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: T.accent }}>Free Plan</div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", margin: "4px 0 8px" }}>
            {state.contacts.length} contacts · {state.deals.length} deals
          </div>
          <div style={{ height: 4, background: "rgba(255,255,255,0.1)", borderRadius: 4 }}>
            <div style={{ width: `${Math.min(100, state.contacts.length * 4)}%`, height: "100%", background: T.gradient, borderRadius: 4 }} />
          </div>
        </div>

        <button
          className="nav-btn"
          style={{ marginTop: 8, fontSize: 11.5, opacity: 0.7 }}
          onClick={() => {
            setState(resetState());
            toast("Demo data restored");
          }}
        >
          <RotateCcw size={13} />
          <span className="nav-label">Reset demo data</span>
        </button>
      </aside>

      {/* Main */}
      <main className="main">
        <header className="topbar">
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: 21, fontWeight: 700, letterSpacing: -0.5 }}>{meta.title}</h1>
            <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>{meta.sub}</p>
          </div>
          <div style={{ flex: 1 }} />
          <div className="search-wrap">
            <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "rgba(255,255,255,0.35)" }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contacts…"
              aria-label="Search contacts"
              className="search-input"
            />
          </div>
          <button
            className="icon-btn"
            aria-label={`${unread} unread messages`}
            title={`${unread} unread messages`}
            onClick={() => {
              setActiveNav("messages");
              if (unread) toast(`${unread} inbound messages`);
            }}
          >
            <Bell size={16} />
            {unread > 0 && <span className="dot" />}
          </button>
          <button className="btn-primary" onClick={() => setAddOpen(true)}>
            <Plus size={14} /> <span className="hide-sm">Add Contact</span>
          </button>
        </header>

        <div className="content">
          <View api={api} />
        </div>
      </main>

      {/* Right rail */}
      <aside className="rail">
        <QuickActionsCard api={api} />
        <div style={{ background: "linear-gradient(135deg,rgba(245,158,11,0.1),rgba(239,68,68,0.1))", borderRadius: 14, border: "1px solid rgba(245,158,11,0.2)", padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
            <div style={{ background: T.gradient, borderRadius: 10, padding: 8, display: "flex" }}>
              <Bot size={20} color="#fff" />
            </div>
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, textAlign: "center", marginBottom: 2 }}>Talk to our new AI</div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", textAlign: "center", marginBottom: 12 }}>Ask Xperia anything about your CRM</div>
          <button onClick={() => setShowChat((v) => !v)} style={{ width: "100%", background: T.gradient, border: "none", borderRadius: 8, padding: 8, cursor: "pointer", color: "#fff", fontSize: 12, fontWeight: 600 }}>
            {showChat ? "Close Chat" : "Start Chat"}
          </button>
        </div>
      </aside>

      {showChat && <AiChat onClose={() => setShowChat(false)} context={aiContext} />}

      <Modal open={addOpen} title="Add contact" onClose={() => setAddOpen(false)}>
        <ContactForm
          onSubmit={(c) => {
            api.addContact(c);
            setAddOpen(false);
            setActiveNav("contacts");
            toast(`${c.name} added`);
          }}
        />
      </Modal>

      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast-item">{t.msg}</div>
        ))}
      </div>
    </div>
  );
}
