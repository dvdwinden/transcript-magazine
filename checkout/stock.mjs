// Stock lives on each issue's Stripe product, as metadata `stock` (a whole
// number). Checkout reads it, and the webhook lowers it after each paid order.
// A product without `stock` set is treated as unlimited, so a missing number
// never blocks a sale.

// Product metadata key holding the most recent orders already counted, so a
// webhook that Stripe sends twice doesn't lower the stock twice
const COUNTED_KEY = 'stock_counted';
const COUNTED_KEEP = 6; // session ids are ~70 chars; metadata values max out at 500

export const ISSUES = {
  two: process.env.PRICE_ISSUE_TWO,
  three: process.env.PRICE_ISSUE_THREE,
  four: process.env.PRICE_ISSUE_FOUR,
};

// Show "only X left" at or below this many copies
export const LOW_STOCK_AT = 15;

function parseStock(product) {
  const n = Number.parseInt(product.metadata?.stock, 10);
  return Number.isFinite(n) ? Math.max(0, n) : null;
}

// { two: { product, stock }, ... } for every issue that has a price set
export async function readStock(stripe) {
  const entries = await Promise.all(
    Object.entries(ISSUES)
      .filter(([, price]) => price)
      .map(async ([id, price]) => {
        const { product } = await stripe.prices.retrieve(price, { expand: ['product'] });
        return [id, { product: product.id, stock: parseStock(product) }];
      }),
  );
  return Object.fromEntries(entries);
}

// Lower stock for every issue in a paid Checkout session, once per session
export async function countSale(stripe, sessionId) {
  const items = await stripe.checkout.sessions.listLineItems(sessionId, {
    expand: ['data.price.product'],
    limit: 20,
  });
  for (const item of items.data) {
    const product = item.price?.product;
    if (!product || typeof product === 'string') continue;
    const counted = (product.metadata?.[COUNTED_KEY] || '').split(',').filter(Boolean);
    if (counted.includes(sessionId)) continue;
    const stock = parseStock(product);
    const metadata = { [COUNTED_KEY]: [...counted, sessionId].slice(-COUNTED_KEEP).join(',') };
    if (stock !== null) metadata.stock = String(Math.max(0, stock - item.quantity));
    await stripe.products.update(product.id, { metadata });
  }
}
