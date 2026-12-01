import Stripe from 'stripe';
import { LOW_STOCK_AT, readStock } from '../stock.mjs';

const SITE_URL = process.env.SITE_URL || 'https://transcriptmag.store';

// The order form asks this on load: { lowAt, issues: { two: 86, three: 11, four: null } }
// null means no stock number is set in Stripe (sold without a limit).
export async function GET() {
  const headers = {
    'Access-Control-Allow-Origin': SITE_URL,
    // Short cache: fresh enough to stop overselling, cheap on Stripe calls
    'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
  };
  try {
    const stock = await readStock(new Stripe(process.env.STRIPE_SECRET_KEY));
    const issues = Object.fromEntries(Object.entries(stock).map(([id, s]) => [id, s.stock]));
    return Response.json({ lowAt: LOW_STOCK_AT, issues }, { headers });
  } catch (error) {
    console.error('Stock lookup failed:', error.message);
    return Response.json({ error: 'unavailable' }, { status: 503, headers });
  }
}
