import { PRICING_MARKDOWN } from '@/lib/pricing-text';

export const dynamic = 'force-static';

// Served at abtme.nyc/i/pricing.md (and abtme.nyc/pricing.md via the frontend
// rewrite): machine-readable pricing for AI agents comparing tools.
export function GET() {
  return new Response(
    `# Pricing: abtme.nyc

abtme.nyc is an open-source link-in-bio builder. Prices are in USD, billed monthly.
Human-readable version: https://abtme.nyc/i/pricing

${PRICING_MARKDOWN}
`,
    { headers: { 'content-type': 'text/markdown; charset=utf-8' } }
  );
}
