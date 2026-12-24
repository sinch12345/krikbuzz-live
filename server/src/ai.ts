const URL_ = process.env.LLM_URL || "https://api.groq.com/openai/v1/chat/completions";
const KEY = process.env.LLM_API_KEY || process.env.GROQ_API_KEY;
const MODEL = process.env.LLM_MODEL || "openai/gpt-oss-20b";
let pausedUntil = 0;

export const viewers = { count: 0 };

// Returns null on any problem, so the app never breaks because of AI
export async function llm(system: string, user: string): Promise<string | null> {
  if (!KEY || Date.now() < pausedUntil) return null;
  try {
    const res = await fetch(URL_, {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        max_completion_tokens: 500,
        ...(URL_.includes("groq.com") && { reasoning_effort: "low", include_reasoning: false }),
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      if (res.status === 429) pausedUntil = Date.now() + 30_000;
      console.warn("AI error:", res.status);
      return null;
    }
    const data: any = await res.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}