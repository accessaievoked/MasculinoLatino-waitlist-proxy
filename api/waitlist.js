import { saveEntry, fetchEntries } from './_sheet.js';

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin',  '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

// ── POST — save a new waitlist entry ──────────────────────────────────────────
async function handlePost(req, res) {
  const body = typeof req.body === 'object' && req.body ? req.body : JSON.parse(req.body || '{}');
  const { name, email, whatsapp, variant_id, variant_title, product_id, product_title } = body;

  if (!name || !email || !whatsapp || !variant_title) {
    return res.status(400).json({ ok: false, error: 'Missing required fields' });
  }

  await saveEntry({
    name, email, whatsapp,
    variant_id: String(variant_id || ''),
    variant_title,
    product_id: String(product_id || ''),
    product_title: product_title || '',
    submitted_at: new Date().toISOString()
  });
  return res.status(200).json({ ok: true });
}

// ── GET — list entries (PIN protected) ────────────────────────────────────────
async function handleGet(req, res) {
  if (!process.env.DASHBOARD_PIN || req.query.pin !== process.env.DASHBOARD_PIN) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }
  return res.status(200).json({ ok: true, entries: await fetchEntries() });
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  try {
    if (req.method === 'POST') return await handlePost(req, res);
    if (req.method === 'GET')  return await handleGet(req, res);
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('[Waitlist] Error:', err);
    return res.status(500).json({ ok: false, error: 'Could not save right now. Please try again.', detail: String(err && err.message || err) });
  }
}
