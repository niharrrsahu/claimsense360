import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { API_BASE_URL } from "@/lib/config";
import { getClaimsHistory } from "@/lib/server-data";

type Claim = Record<string, any>;
type FollowUp = { label: string; prompt: string };

const inr = (n: any) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const risk = (c: Claim) => Number(c.overall_risk_score ?? c.fraud_score ?? 0);
const band = (c: Claim) => c.risk_band || (risk(c) >= 50 ? "High risk" : risk(c) >= 30 ? "Medium risk" : "Low risk");

function claimLine(c: Claim) {
  return `- **Claim #${c.id} (${c.customer_name || "Unknown"})**: risk **${risk(c).toFixed(1)}/100** (${band(c)}), ${inr(c.claim_amount)}, ${c.vehicle_make_model || "vehicle n/a"} → *${c.recommended_action || "Review"}*`;
}

function claimAudit(c: Claim) {
  return [
    `📋 **Claim #${c.id} audit: ${c.customer_name || "Unknown"}**`,
    "",
    `- **Risk score**: ${risk(c).toFixed(1)}/100 (${band(c)})`,
    `- **Claim amount**: ${inr(c.claim_amount)} (vehicle value ${inr(c.vehicle_price)})`,
    `- **Vehicle**: ${c.vehicle_make_model || "n/a"}${c.vehicle_age != null ? `, ${c.vehicle_age} yrs old` : ""}`,
    `- **Incident**: ${c.accident_area || "n/a"} area, fault: ${c.fault || "n/a"}, severity: ${c.incident_severity || c.damage_severity || "n/a"}`,
    `- **Police report**: ${c.police_report_filed ? "filed ✓" : "not filed ⚠️"} · **Witness**: ${c.witness_present ? "present ✓" : "none ⚠️"}`,
    `- **Past claims**: ${c.past_claims ?? "n/a"} · **Driver rating**: ${c.driver_rating ?? "n/a"}/5`,
    `- **AI recommendation**: **${c.recommended_action || "Review"}**`,
    "",
    `📝 *${c.incident_description || "No description provided."}*`,
  ].join("\n");
}

function followUpsFor(claims: Claim[]): FollowUp[] {
  const top = [...claims].sort((a, b) => risk(b) - risk(a))[0];
  const out: FollowUp[] = [{ label: "🚨 High-Risk Claims", prompt: "Show me all high-risk fraud claims summary" }];
  if (top) out.push({ label: `📋 Audit Claim #${top.id}`, prompt: `Explain claim #${top.id}` });
  out.push({ label: "📊 Portfolio Stats", prompt: "Explain total portfolio statistics and average claim amount" });
  return out;
}

function groundedAnswer(question: string, claims: Claim[]): string {
  const q = question.toLowerCase();
  if (!claims.length) {
    return "No claims are on record yet. Submit one from **New Claim** and I'll score and explain it.";
  }

  const idMatch = q.match(/(?:claim\s*#?\s*|#)(\d+)/);
  if (idMatch) {
    const c = claims.find((x) => String(x.id) === idMatch[1]);
    return c
      ? claimAudit(c)
      : `⚠️ Claim #${idMatch[1]} isn't in the current portfolio. Try one of: ${claims.slice(0, 5).map((x) => `#${x.id}`).join(", ")}.`;
  }
  if (q.includes("latest") || q.includes("recent") || q.includes("newest")) {
    const latest = [...claims].sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))[0];
    return claimAudit(latest);
  }

  const byName = claims.find((c) => c.customer_name && q.includes(String(c.customer_name).toLowerCase()));
  if (byName) return claimAudit(byName);

  if (/\b(hi|hello|hey|namaste)\b/.test(q) || q.includes("who are you")) {
    const high = claims.filter((c) => risk(c) >= 50).length;
    return `👋 **Hi! I'm the ClaimSense 360 Copilot.**\n\nI'm watching **${claims.length} claims** right now, **${high}** of them high-risk. Ask me about any claim number, customer, fraud risk or portfolio stats.`;
  }

  if (q.includes("fraud") || q.includes("high") || q.includes("risk") || q.includes("flag") || q.includes("queue")) {
    const high = claims.filter((c) => risk(c) >= 50).sort((a, b) => risk(b) - risk(a));
    if (!high.length) return "✅ **No high-risk claims** right now. Every claim scores below 50/100.";
    return `🚨 **High-risk claims (${high.length})**\n\n${high.slice(0, 6).map(claimLine).join("\n")}\n\nOpen **Fraud** for the full investigation queue.`;
  }

  if (q.includes("amount") || q.includes("highest") || q.includes("expensive") || q.includes("financial") || q.includes("value") || q.includes("cost")) {
    const sorted = [...claims].sort((a, b) => Number(b.claim_amount || 0) - Number(a.claim_amount || 0));
    const total = claims.reduce((s, c) => s + Number(c.claim_amount || 0), 0);
    return `💰 **Financial exposure**\n\n${sorted.slice(0, 3).map(claimLine).join("\n")}\n\n- **Total exposure**: ${inr(total)} across ${claims.length} claims`;
  }

  if (q.includes("settle") || q.includes("fast") || q.includes("auto") || q.includes("approve")) {
    const fast = claims.filter((c) => risk(c) < 30);
    const pct = Math.round((fast.length / claims.length) * 100);
    return `⚡ **Fast-track eligibility**\n\n- **${fast.length} of ${claims.length} claims (${pct}%)** score below 30/100 and qualify for auto-approval.\n- The rest go to adjuster review or SIU audit.`;
  }

  const total = claims.reduce((s, c) => s + Number(c.claim_amount || 0), 0);
  const avgRisk = claims.reduce((s, c) => s + risk(c), 0) / claims.length;
  const high = claims.filter((c) => risk(c) >= 50).length;
  const med = claims.filter((c) => risk(c) >= 30 && risk(c) < 50).length;
  return [
    "📊 **Portfolio overview**",
    "",
    `- **Claims**: ${claims.length}`,
    `- **Average risk**: ${avgRisk.toFixed(1)}/100`,
    `- **Average claim**: ${inr(Math.round(total / claims.length))} · **Total**: ${inr(total)}`,
    `- **Bands**: 🔴 ${high} high · 🟡 ${med} medium · 🟢 ${claims.length - high - med} low`,
    "",
    `Ask about a claim number (e.g. *Explain claim #${claims[0].id}*), a customer name, fraud risk or settlement rate.`,
  ].join("\n");
}

// Hard daily cap on paid AI calls per server instance (AI_DAILY_LIMIT, default 100): a key can never run up a bill.
const AI_USE = { day: "", n: 0 };
function aiBudgetOk(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (AI_USE.day !== today) { AI_USE.day = today; AI_USE.n = 0; }
  if (AI_USE.n >= Number(process.env.AI_DAILY_LIMIT || 100)) return false;
  AI_USE.n += 1;
  return true;
}

async function askGemini(question: string, claims: Claim[]): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey || !aiBudgetOk()) return null;
  const context = claims
    .slice(0, 40)
    .map(
      (c) =>
        `#${c.id} ${c.customer_name}; ${c.vehicle_make_model}; amount ${c.claim_amount}; risk ${risk(c).toFixed(1)} (${band(c)}); action ${c.recommended_action}; police ${c.police_report_filed ? "yes" : "no"}; witness ${c.witness_present ? "yes" : "no"}; ${String(c.incident_description || "").slice(0, 200)}`
    )
    .join("\n");
  const models = [process.env.GEMINI_MODEL, "gemini-3.8-flash", "gemini-flash-latest"].filter(Boolean) as string[];
  for (const model of models) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text:
                  "You are ClaimSense 360 Copilot, an insurance claims and fraud analyst. Answer using ONLY the claims data given. " +
                  "If the data doesn't contain the answer, say so. Be concise; use short markdown bullets and **bold** for key numbers. " +
                  "Reply in the user's language (English or Hinglish).",
              },
            ],
          },
          contents: [{ role: "user", parts: [{ text: `CLAIMS DATA:\n${context}\n\nQUESTION: ${question}` }] }],
          generationConfig: { maxOutputTokens: 700 },
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("").trim();
      if (text) return text;
    } catch {
      // try next model
    }
  }
  return null;
}

export async function POST(request: Request) {
  let question = "";
  try {
    const body = await request.json();
    question = String(body?.question || "").trim().slice(0, 2000);
  } catch {
    // fall through
  }
  if (!question) {
    return NextResponse.json({ answer: "Please type a question." }, { status: 400 });
  }

  // 0. Gemini key set on Vercel: AI answer grounded in the same claims the dashboard shows (daily-capped).
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) {
    const claims = (await getClaimsHistory(50).catch(() => [])) as Claim[];
    const llm = claims.length ? await askGemini(question, claims) : null;
    if (llm) return NextResponse.json({ answer: llm, followUpActions: followUpsFor(claims), source: "gemini" });
  }

  // 1. Backend copilot: grounded in the live claims database (+ Gemini/Claude there).
  const token = (await cookies()).get("cs_token")?.value;
  try {
    const res = await fetch(`${API_BASE_URL}/copilot/ask`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ question }),
      signal: AbortSignal.timeout(25000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.answer) {
        const claims = (await getClaimsHistory(50).catch(() => [])) as Claim[];
        return NextResponse.json({ answer: data.answer, followUpActions: followUpsFor(claims), source: "backend" });
      }
    }
  } catch {
    // backend asleep or down: answer from the claims the dashboard shows
  }

  // 2. Backend unavailable: same claims the UI shows, via Gemini if configured, else rules.
  const claims = (await getClaimsHistory(50).catch(() => [])) as Claim[];
  const llm = await askGemini(question, claims);
  return NextResponse.json({
    answer: llm || groundedAnswer(question, claims),
    followUpActions: followUpsFor(claims),
    source: llm ? "gemini" : "rules",
  });
}
