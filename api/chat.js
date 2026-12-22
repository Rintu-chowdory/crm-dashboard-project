/**
 * Serverless proxy for the CRM assistant.
 *
 * The browser never sees the API key: it posts { messages, context } here and
 * this function talks to Anthropic. Without ANTHROPIC_API_KEY it answers 501 so
 * the UI can say plainly that the assistant is not configured.
 */

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514";
const MAX_MESSAGES = 10;
const MAX_CHARS = 2000;
const TIMEOUT_MS = 25000;

const SYSTEM = [
  "You are Xperia, a concise CRM assistant inside a sales dashboard.",
  "Answer from the dashboard context provided. If something is not in the context, say you do not have that number.",
  "Keep replies under 120 words, plain text, no markdown headings.",
].join(" ");

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function sanitize(messages) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(501).json({ error: "ANTHROPIC_API_KEY is not configured on this deployment" });
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return res.status(400).json({ error: "Invalid JSON body" });
  }

  const messages = sanitize(body.messages);
  if (!messages.length) {
    return res.status(400).json({ error: "No messages supplied" });
  }

  const context = typeof body.context === "string" ? body.context.slice(0, MAX_CHARS) : "";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 800,
        system: context ? `${SYSTEM}\n\nDashboard context: ${context}` : SYSTEM,
        messages,
      }),
    });

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      const message = data?.error?.message || `Upstream error ${upstream.status}`;
      return res.status(502).json({ error: message });
    }

    const reply = Array.isArray(data.content)
      ? data.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim()
      : "";

    return res.status(200).json({ reply: reply || "I could not produce an answer for that." });
  } catch (err) {
    const aborted = err?.name === "AbortError";
    return res.status(aborted ? 504 : 502).json({ error: aborted ? "The assistant timed out" : "The assistant is unreachable" });
  } finally {
    clearTimeout(timer);
  }
}
