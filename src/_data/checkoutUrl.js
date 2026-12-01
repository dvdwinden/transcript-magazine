// Production builds post orders to the Vercel function; local dev posts to
// checkout/dev-server.mjs (run `npm run dev` inside checkout/).
module.exports = process.env.NODE_ENV === "production"
  ? "https://transcript-checkout.vercel.app/api/checkout"
  : "http://localhost:3001/api/checkout";
