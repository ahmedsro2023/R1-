// POST /api/lead  ->  creates a Lead in Zoho CRM.
// Runs on Vercel as a serverless function. Set these in Vercel → Project → Settings → Environment Variables:
//   ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN   (from a Zoho "Self Client", scope ZohoCRM.modules.leads.CREATE)
//   ZOHO_ACCOUNTS_URL  default https://accounts.zoho.com   (use the domain of the Zoho data centre the account is on, e.g. .eu, .in, .com.au, .sa)
//   ZOHO_API_DOMAIN    default https://www.zohoapis.com
//   ZOHO_MODULE        default Leads
//   ZOHO_LEAD_SOURCE   default Website
//   TURNSTILE_SECRET   optional, enables Cloudflare Turnstile verification when the form sends a token
// If Zoho is not configured or fails, the endpoint returns an error and the page offers WhatsApp instead.
export const prerender = false;

const env = (k: string, d = '') => (process.env[k] ?? (import.meta as any).env?.[k] ?? d) as string;
let token: { v: string; exp: number } | null = null;
const hits = new Map<string, number[]>();

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const clean = (v: unknown, max = 500) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

async function accessToken() {
  if (token && token.exp > Date.now() + 60_000) return token.v;
  const q = new URLSearchParams({ refresh_token: env('ZOHO_REFRESH_TOKEN'), client_id: env('ZOHO_CLIENT_ID'), client_secret: env('ZOHO_CLIENT_SECRET'), grant_type: 'refresh_token' });
  const r = await fetch(`${env('ZOHO_ACCOUNTS_URL', 'https://accounts.zoho.com')}/oauth/v2/token?${q}`, { method: 'POST' });
  const j: any = await r.json().catch(() => ({}));
  if (!j.access_token) throw new Error('zoho auth failed');
  token = { v: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return token.v;
}

export async function POST({ request, clientAddress }: { request: Request; clientAddress?: string }) {
  // basic rate limit per instance: 5 requests / 10 min / IP
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || clientAddress || 'x';
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 600_000);
  if (list.length >= 5) return json({ ok: false, error: 'too many requests' }, 429);
  list.push(now); hits.set(ip, list);

  let b: any;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'bad json' }, 400); }
  const f = b.fields || {};
  if (f.company_website) return json({ ok: true }); // honeypot: pretend success
  const name = clean(b.name, 120), phone = clean(b.phone, 20).replace(/[\s-]/g, ''), email = clean(b.email, 120);
  if (name.length < 2 || !/^(\+?971|0)?5\d{8}$/.test(phone)) return json({ ok: false, error: 'invalid name or phone' }, 422);

  const secret = env('TURNSTILE_SECRET');
  if (secret) {
    const v: any = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret, response: clean(b.turnstile, 2048), remoteip: ip }) }).then(r => r.json()).catch(() => ({}));
    if (!v.success) return json({ ok: false, error: 'verification failed' }, 403);
  }
  if (!env('ZOHO_REFRESH_TOKEN') || !env('ZOHO_CLIENT_ID')) return json({ ok: false, error: 'crm not configured' }, 503);

  const parts = name.split(/\s+/);
  const last = parts.length > 1 ? parts.pop()! : parts[0];
  const first = parts.length && parts[0] !== last ? parts.join(' ') : '';
  const mobile = phone.startsWith('+') ? phone : phone.startsWith('971') ? '+' + phone : '+971' + phone.replace(/^0/, '');
  const utm = b.utm || {};
  const lines = [
    `Request: ${clean(b.type, 200)}`,
    f.make || f.model ? `Car: ${clean(f.make, 60)} ${clean(f.model, 80)}`.trim() : '',
    f.engine ? `Engine: ${clean(f.engine, 80)}` : '',
    f.service ? `Service: ${clean(f.service, 120)}` : '',
    f.date ? `Preferred date: ${clean(f.date, 20)}${f.slot ? ', ' + clean(f.slot, 40) : ''}` : '',
    f.pickup ? 'Pickup & delivery: yes' : '',
    b.build ? `Build:\n${clean(b.build, 2000)}` : '',
    b.estimate ? `Estimate: ${clean(b.estimate, 40)}` : '',
    b.buildUrl ? `Build link: ${clean(b.buildUrl, 1500)}` : '',
    f.notes ? `Notes: ${clean(f.notes, 1000)}` : '',
    `Page: ${clean(b.page, 200)}`,
    Object.keys(utm).length ? `UTM: ${Object.entries(utm).map(([k, v]) => `${k}=${clean(v, 80)}`).join(' ')}` : '',
  ].filter(Boolean);

  const record: Record<string, unknown> = {
    Last_Name: last, First_Name: first || undefined, Mobile: mobile, Email: email || undefined,
    Company: name, // Zoho Leads requires Company; individuals use their own name
    Lead_Source: env('ZOHO_LEAD_SOURCE', 'Website'),
    Description: lines.join('\n'),
  };
  try {
    const t = await accessToken();
    const r = await fetch(`${env('ZOHO_API_DOMAIN', 'https://www.zohoapis.com')}/crm/v8/${env('ZOHO_MODULE', 'Leads')}`, {
      method: 'POST', headers: { Authorization: `Zoho-oauthtoken ${t}`, 'content-type': 'application/json' },
      body: JSON.stringify({ data: [record], trigger: ['workflow'] }),
    });
    const j: any = await r.json().catch(() => ({}));
    const row = j?.data?.[0];
    if (!r.ok || row?.status !== 'success') { console.error('zoho', r.status, JSON.stringify(j).slice(0, 500)); return json({ ok: false, error: 'crm rejected' }, 502); }
    return json({ ok: true, id: row.details?.id });
  } catch (e: any) {
    console.error('zoho error', e?.message);
    return json({ ok: false, error: 'crm unavailable' }, 502);
  }
}
export const ALL = () => json({ ok: false, error: 'method not allowed' }, 405);
