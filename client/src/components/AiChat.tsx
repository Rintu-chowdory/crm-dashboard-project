import { useEffect, useRef, useState } from "react";
import { Bot, Send, X, Sparkles } from "lucide-react";
import { T } from "@/components/ui-kit";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

const GREETING =
  "Hi! I'm Xperia, your CRM assistant. Ask me about your contacts, deals or sales targets.";

/**
 * Chat panel. Talks to the serverless proxy at /api/chat so the API key never
 * reaches the browser (the previous version called api.anthropic.com directly,
 * which always failed: no key, and CORS blocks browser calls).
 */
export default function AiChat({ onClose, context }: { onClose: () => void; context: string }) {
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", content: GREETING }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-10), context }),
      });

      if (res.status === 501) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              "The assistant isn't configured yet. Add ANTHROPIC_API_KEY to the deployment's environment variables and it will start answering.",
          },
        ]);
        return;
      }

      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: `The assistant returned an error (${res.status}). ${detail.slice(0, 160)}` },
        ]);
        return;
      }

      const data = (await res.json()) as { reply?: string };
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply?.trim() || "No answer came back." }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Could not reach the assistant. Check your connection and try again." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: 16,
        right: 16,
        width: "min(340px, calc(100vw - 32px))",
        background: "#12121e",
        border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: 16,
        display: "flex",
        flexDirection: "column",
        boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
        zIndex: 150,
        maxHeight: "min(460px, 70vh)",
      }}
      role="dialog"
      aria-label="Xperia AI"
    >
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ background: T.gradient, borderRadius: 8, padding: 4, display: "flex" }}>
            <Bot size={14} color="#fff" />
          </div>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Xperia AI</span>
        </div>
        <button onClick={onClose} aria-label="Close chat" style={{ background: "none", border: "none", cursor: "pointer", color: T.muted, padding: 2 }}>
          <X size={15} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 8, minHeight: 120 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            <div
              style={{
                maxWidth: "85%",
                padding: "8px 11px",
                borderRadius: m.role === "user" ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                background: m.role === "user" ? T.gradient : "rgba(255,255,255,0.07)",
                fontSize: 12.5,
                lineHeight: 1.5,
                whiteSpace: "pre-wrap",
              }}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: "flex", gap: 4, padding: "8px 11px", background: "rgba(255,255,255,0.07)", borderRadius: "12px 12px 12px 2px", width: "fit-content" }}>
            {[0, 1, 2].map((i) => (
              <span key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: T.accent, display: "inline-block", animation: `bounce 1s ${i * 0.15}s infinite` }} />
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        style={{ padding: "10px 12px", borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", gap: 8 }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Xperia…"
          aria-label="Message Xperia"
          style={{ flex: 1, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "8px 10px", fontSize: 12.5, color: "#fff", outline: "none" }}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send"
          style={{ background: T.gradient, border: "none", borderRadius: 8, padding: "8px 11px", cursor: loading || !input.trim() ? "not-allowed" : "pointer", opacity: loading || !input.trim() ? 0.55 : 1, display: "flex", alignItems: "center" }}
        >
          <Send size={13} color="#fff" />
        </button>
      </form>
      <div style={{ fontSize: 9.5, color: T.faint, textAlign: "center", padding: "0 12px 10px", display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
        <Sparkles size={10} /> Answers are generated from your dashboard numbers
      </div>
    </div>
  );
}
