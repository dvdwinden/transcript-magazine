import Stripe from 'stripe';
import { MAX_COPIES_PER_ISSUE, REGIONS, postageFor } from '../shipping.mjs';
import { ISSUES, readStock } from '../stock.mjs';

// Issues are sold by their Stripe price IDs (env vars, see stock.mjs). An issue
// without one is treated as sold out, so removing the env var stops selling it.

const SITE_URL = process.env.SITE_URL || 'https://transcriptmag.store';

// Destinations and postage live in ../shipping.mjs, shared with the site
const backToSite = (query = '') => Response.redirect(`${SITE_URL}/${query}#buy`, 303);

export async function POST(request) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return backToSite();
  }

  const issues = [...new Set(form.getAll('issue'))].filter((id) => ISSUES[id]);
  const regionId = form.get('region');
  const region = REGIONS[regionId];
  if (!issues.length || !region) return backToSite();

  // Copies are chosen on the site, not in Checkout, because the count decides
  // whether the order goes as a letterbox / small parcel or a full parcel.
  const copies = Object.fromEntries(issues.map((id) => [
    id, Math.min(MAX_COPIES_PER_ISSUE, Math.max(1, Number.parseInt(form.get(`qty_${id}`), 10) || 1)),
  ]));
  const totalCopies = Object.values(copies).reduce((a, b) => a + b, 0);
  const postage = postageFor(regionId, totalCopies);

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    // Never sell more than is left. The site already limits this, but stock
    // can change between loading the page and pressing Checkout.
    const stock = await readStock(stripe);
    const short = issues.some((id) => stock[id]?.stock !== null && copies[id] > stock[id]?.stock);
    if (short) return backToSite('?checkout=stock');

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: issues.map((id) => ({ price: ISSUES[id], quantity: copies[id] })),
      shipping_address_collection: { allowed_countries: region.countries },
      shipping_options: [{
        shipping_rate_data: {
          type: 'fixed_amount',
          display_name: postage.name,
          fixed_amount: { amount: postage.amount, currency: 'eur' },
        },
      }],
      success_url: `${SITE_URL}/thanks/`,
      cancel_url: `${SITE_URL}/#buy`,
    });
    return Response.redirect(session.url, 303);
  } catch (error) {
    console.error('Checkout session failed:', error.message);
    return backToSite('?checkout=error');
  }
}

export function GET() {
  return backToSite();
}
