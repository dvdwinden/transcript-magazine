// Runs the api/ functions on localhost so the shop can be tried without Vercel.
// Start with `npm run dev` from this folder; it reads the IDs and key from .env.
import { createServer } from 'node:http';
import * as checkout from './api/checkout.js';
import * as stock from './api/stock.js';
import * as webhook from './api/stripe-webhook.js';

const ROUTES = { '/api/checkout': checkout, '/api/stock': stock, '/api/stripe-webhook': webhook };

const PORT = Number(process.env.PORT) || 3001;

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const handler = ROUTES[url.pathname]?.[req.method];
  if (!handler) {
    res.writeHead(404).end('Not found');
    return;
  }

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const request = new Request(url, {
    method: req.method,
    headers: req.headers,
    body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
  });

  const response = await handler(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(PORT, () => {
  console.log(`Checkout running on http://localhost:${PORT}/api/checkout`);
  if (!process.env.STRIPE_SECRET_KEY) console.warn('STRIPE_SECRET_KEY is empty: add it to checkout/.env');
});
