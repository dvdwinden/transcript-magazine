// Postage comes from the checkout function's table, so the order form and
// Stripe always charge the same amounts. The query string makes Node load a
// fresh copy on every build, so edits show up while `npm run dev` runs.
module.exports = async () =>
  (await import(`../../checkout/shipping.mjs?build=${Date.now()}`)).default;
