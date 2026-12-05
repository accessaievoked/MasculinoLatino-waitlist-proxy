// Talks to the Google Apps Script web app that stores entries in a Google Sheet.
const URL_ = () => process.env.SHEET_WEBHOOK_URL;
const SECRET = () => process.env.SHEET_SECRET;

function need() {
  if (!URL_() || !SECRET()) throw new Error('Missing SHEET_WEBHOOK_URL / SHEET_SECRET environment variables');
}

export async function saveEntry(entry) {
  need();
  const r = await fetch(URL_(), {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret: SECRET(), entry })
  });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(j.error || 'Sheet save failed (' + r.status + ')');
  return j;
}

export async function fetchEntries() {
  need();
  const r = await fetch(URL_() + '?secret=' + encodeURIComponent(SECRET()), { redirect: 'follow' });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(j.error || 'Sheet read failed (' + r.status + ')');
  const entries = j.entries || [];
  entries.sort((a, b) => new Date(b.submitted_at || 0) - new Date(a.submitted_at || 0));
  return entries;
}
