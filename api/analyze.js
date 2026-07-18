const Anthropic = require("@anthropic-ai/sdk");

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const RISK_CATEGORIES = [
  "auto_renewal",
  "unlimited_liability",
  "unilateral_termination",
  "ip_assignment",
  "non_compete",
  "indemnification",
  "hidden_fees",
  "arbitration_waiver_of_rights",
  "data_ownership",
  "exclusivity_lock_in",
];

const SYSTEM_PROMPT = `You are a contract risk analyst. Given raw contract text, identify risky clauses across these categories: ${RISK_CATEGORIES.join(
  ", "
)}.

Respond with ONLY valid JSON matching this shape, no prose:
{
  "risk_score": <0-100 integer, overall risk to the party reviewing this>,
  "summary": "<2-3 sentence plain-English summary>",
  "flags": [
    {
      "category": "<one of the categories above>",
      "severity": "low" | "medium" | "high",
      "clause_excerpt": "<the exact or near-exact text of the risky clause>",
      "explanation": "<why this is risky, in plain English>"
    }
  ]
}

If no risky clauses are found in a category, omit it. If the text is not a contract, set risk_score to 0 and flags to [] and explain in summary.`;

function checkAuth(req) {
  const key = req.headers["x-api-key"];
  const validKeys = (process.env.API_KEYS || "").split(",").filter(Boolean);
  return validKeys.length === 0 || validKeys.includes(key);
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Use POST" });
    return;
  }

  if (!checkAuth(req)) {
    res.status(401).json({ error: "Missing or invalid x-api-key header" });
    return;
  }

  const { contract_text } = req.body || {};
  if (!contract_text || typeof contract_text !== "string" || contract_text.trim().length < 20) {
    res.status(400).json({ error: "Provide contract_text as a non-empty string (min 20 chars)" });
    return;
  }
  if (contract_text.length > 100000) {
    res.status(400).json({ error: "contract_text too long (max 100,000 chars)" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: contract_text }],
    });

    const raw = message.content[0].text;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      parsed = match ? JSON.parse(match[0]) : null;
    }

    if (!parsed) {
      res.status(502).json({ error: "Model did not return parseable JSON" });
      return;
    }

    res.status(200).json(parsed);
  } catch (err) {
    res.status(500).json({ error: "Analysis failed", detail: err.message });
  }
};
