# Contract Risk API

Send raw contract text, get back structured risk flags: auto-renewal traps, unlimited
liability, unilateral termination, IP assignment, non-competes, indemnification, hidden
fees, arbitration clauses, data ownership, exclusivity lock-in.

Built for the narrow gap that generic document-extraction APIs (AWS Textract, Google
Document AI) don't cover: those pull text/fields out of a document, they don't judge
whether a clause is dangerous. This does the judgment call.

## API

`POST /api/analyze`

Headers: `x-api-key: <your key>` (set via `API_KEYS` env var, comma-separated)

Body:
```json
{ "contract_text": "This Agreement automatically renews for successive one-year terms unless either party provides 90 days notice..." }
```

Response:
```json
{
  "risk_score": 72,
  "summary": "This contract contains an auto-renewal clause with a long opt-out window and an uncapped indemnification clause.",
  "flags": [
    {
      "category": "auto_renewal",
      "severity": "medium",
      "clause_excerpt": "automatically renews for successive one-year terms unless either party provides 90 days notice",
      "explanation": "90-day notice window is easy to miss, locking you into another full year."
    }
  ]
}
```

## Setup

```bash
npm install
cp .env.example .env   # fill in ANTHROPIC_API_KEY and API_KEYS
vercel dev              # local testing
vercel --prod            # deploy
```

## Getting paying customers (no audience needed)

This is built to be sold through marketplaces that already have buyer traffic, not
through building a following:

1. **Zyla API Hub** (zylalabs.com) — active alternative to RapidAPI (RapidAPI's public
   marketplace has been declining since the Nokia acquisition). List this API,
   set per-call pricing (e.g. $0.05-0.25/call or tiered monthly plans), Zyla handles
   billing/metering.
2. **Cloud marketplaces** (AWS Marketplace, Azure Marketplace) once there's usage
   history — procurement teams search these directly with budget pre-approved.
3. **Direct to legal-tech / contract-management SaaS vendors** as a white-labeled
   "risk check" add-on to their existing product (they have the audience, you supply
   the capability via API).

Pricing sanity check: a Claude Sonnet call here costs roughly $0.01-0.03 depending on
contract length. Charging $0.10-0.25/call or bundling into a $29-99/mo plan (500-2000
calls) leaves healthy margin.
