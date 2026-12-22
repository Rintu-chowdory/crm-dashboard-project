import { ReactNode, CSSProperties, useEffect } from "react";
import { X } from "lucide-react";

export const T = {
  bg: "#0b0b14",
  card: "rgba(255,255,255,0.03)",
  cardStrong: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.08)",
  muted: "rgba(255,255,255,0.45)",
  faint: "rgba(255,255,255,0.28)",
  text: "#ffffff",
  accent: "#f59e0b",
  accent2: "#ef4444",
  green: "#4ade80",
  blue: "#60a5fa",
  purple: "#a78bfa",
  gradient: "linear-gradient(135deg,#f59e0b,#ef4444)",
};

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function Card({
  children,
  title,
  action,
  style,
  padding = 20,
}: {
  children?: ReactNode;
  title?: ReactNode;
  action?: ReactNode;
  style?: CSSProperties;
  padding?: number;
}) {
  return (
    <div style={{ background: T.card, border: T.border, borderRadius: 16, padding, minWidth: 0, ...style }}>
      {(title || action) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 12 }}>
          <div style={{ fontSize: 15, fontWeight: 600, minWidth: 0 }}>{title}</div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  variant = "ghost",
  icon: Icon,
  style,
  type = "button",
  disabled,
  title,
}: {
  children?: ReactNode;
  onClick?: () => void;
  variant?: "ghost" | "primary" | "danger" | "bare";
  icon?: React.ComponentType<{ size?: number; color?: string }>;
  style?: CSSProperties;
  type?: "button" | "submit";
  disabled?: boolean;
  title?: string;
}) {
  const base: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    padding: "7px 12px",
    borderRadius: 9,
    border: "none",
    fontSize: 12.5,
    fontWeight: 600,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.5 : 1,
    transition: "all .15s",
    whiteSpace: "nowrap",
  };
  const styles: Record<string, CSSProperties> = {
    ghost: { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.75)" },
    primary: { background: T.gradient, color: "#fff" },
    danger: { background: "rgba(239,68,68,0.14)", color: "#fca5a5" },
    bare: { background: "transparent", color: "rgba(255,255,255,0.5)", padding: 6 },
  };
  return (
    <button type={type} title={title} onClick={onClick} disabled={disabled} style={{ ...base, ...styles[variant], ...style }}>
      {Icon && <Icon size={13} />}
      {children}
    </button>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "green" | "amber" | "red" | "blue" | "neutral" }) {
  const tones: Record<string, { bg: string; fg: string }> = {
    green: { bg: "rgba(74,222,128,0.15)", fg: "#4ade80" },
    amber: { bg: "rgba(245,158,11,0.15)", fg: "#f59e0b" },
    red: { bg: "rgba(239,68,68,0.15)", fg: "#f87171" },
    blue: { bg: "rgba(96,165,250,0.15)", fg: "#60a5fa" },
    neutral: { bg: "rgba(255,255,255,0.08)", fg: "rgba(255,255,255,0.6)" },
  };
  const t = tones[tone] ?? tones.neutral;
  return (
    <span style={{ background: t.bg, color: t.fg, fontSize: 10.5, fontWeight: 700, padding: "3px 8px", borderRadius: 6, letterSpacing: 0.2 }}>
      {children}
    </span>
  );
}

export const inputStyle: CSSProperties = {
  width: "100%",
  background: "rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 9,
  padding: "9px 11px",
  fontSize: 13,
  color: "#fff",
  outline: "none",
};

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span style={{ display: "block", fontSize: 11, color: T.muted, marginBottom: 5, letterSpacing: 0.4 }}>{label}</span>
      {children}
    </label>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200, padding: 20 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ background: "#12121e", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 16, width: "100%", maxWidth: 460, padding: 20, boxShadow: "0 24px 60px rgba(0,0,0,0.6)" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{title}</div>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", padding: 2 }}>
            <X size={16} />
          </button>
        </div>
        {children}
        {footer && <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>{footer}</div>}
      </div>
    </div>
  );
}

export function Progress({ value, tone = T.green }: { value: number; tone?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div style={{ height: 8, background: "rgba(255,255,255,0.08)", borderRadius: 8, overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: tone, borderRadius: 8, transition: "width .3s" }} />
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div style={{ color: T.faint, fontSize: 13, textAlign: "center", padding: "28px 0" }}>{children}</div>;
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 14 }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, letterSpacing: -0.3 }}>{children}</h2>
      {hint && <span style={{ fontSize: 11.5, color: T.faint }}>{hint}</span>}
    </div>
  );
}
