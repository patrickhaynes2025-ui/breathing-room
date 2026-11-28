/* The guide on the live site. The browser sends the prompt it built (js/ai.js); this route adds the
   guide's rules, calls Claude with the server's ANTHROPIC_API_KEY, and returns the JSON answer.
   The key never reaches the browser. Set ANTHROPIC_API_KEY (and optionally GUIDE_MODEL) in Vercel. */
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();
const MODEL = process.env.GUIDE_MODEL || "claude-opus-5-5";
const RULES = `You are the guide inside Breathing Room, a 10 minute morning habit that helps a working professional move one 90-day goal forward each day.
Voice: warm, plain, specific, short sentences. Never use em dashes. Sentence case.
Hard rules: no medical advice; no personal financial or investment advice (money ideas are education: a fact, a question to ask, a habit); no guaranteed outcomes; never invent facts, statistics or sources.
If the person's text mentions crisis, self-harm or being unsafe, reply with JSON {"crisis":true} only.
Reply with only the JSON the request asks for, no other text.`;

function json(text) {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  try { return JSON.parse(t); } catch {}
  const m = t.match(/[\[{][\s\S]*[\]}]/);
  return m ? JSON.parse(m[0]) : null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "post_only" });
  /* only this site's own pages may call it */
  const origin = req.headers.origin || "";
  if (origin && !origin.endsWith(req.headers.host)) return res.status(403).json({ error: "origin" });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "no_key" });
  const { prompt, tier } = req.body || {};
  if (typeof prompt !== "string" || prompt.length < 20 || prompt.length > 8000) return res.status(400).json({ error: "bad_prompt" });
  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: RULES,
      output_config: { effort: tier === "quick" ? "low" : "medium" },
      messages: [{ role: "user", content: prompt }],
    });
    if (response.stop_reason === "refusal") return res.status(200).json({ value: null, refusal: true });
    const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    return res.status(200).json({ value: json(text) });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "rate_limited" });
    if (error instanceof Anthropic.APIError) return res.status(502).json({ error: "upstream", status: error.status });
    return res.status(500).json({ error: "server" });
  }
}
