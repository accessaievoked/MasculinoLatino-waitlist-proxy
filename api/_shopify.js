// Shared Shopify Admin API helper.
// Uses the client credentials grant (Dev Dashboard app) to get a short-lived
// (24h) access token and refreshes it automatically. No static shpat_ token needed.

const SHOP        = process.env.SHOPIFY_SHOP || 'fk2cer-ad';   // the xxxx in xxxx.myshopify.com
const API_VERSION = process.env.SHOPIFY_API_VERSION || '2025-10';

let cached = { token: null, expiresAt: 0 };

async function getToken() {
  // A static token (SHOPIFY_ADMIN_TOKEN) takes priority when set
  if (process.env.SHOPIFY_ADMIN_TOKEN) return process.env.SHOPIFY_ADMIN_TOKEN;

  // Reuse the token while it is still valid (refresh 5 minutes early)
  if (cached.token && Date.now() < cached.expiresAt - 5 * 60 * 1000) return cached.token;

  const clientId = process.env.SHOPIFY_CLIENT_ID;
  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('Missing SHOPIFY_CLIENT_ID / SHOPIFY_CLIENT_SECRET environment variables');
  }

  const r = await fetch(`https://${SHOP}.myshopify.com/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials'
    })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    throw new Error('Token request failed: ' + (j.error_description || j.error || r.status));
  }
  cached = { token: j.access_token, expiresAt: Date.now() + (j.expires_in || 86399) * 1000 };
  return cached.token;
}

export async function adminFetch(query, variables = {}) {
  const run = async () => {
    const token = await getToken();
    return fetch(`https://${SHOP}.myshopify.com/admin/api/${API_VERSION}/graphql.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
      body: JSON.stringify({ query, variables })
    });
  };
  let r = await run();
  if (r.status === 401) {            // token expired or was revoked: get a fresh one and retry once
    cached = { token: null, expiresAt: 0 };
    r = await run();
  }
  return r.json();
}
