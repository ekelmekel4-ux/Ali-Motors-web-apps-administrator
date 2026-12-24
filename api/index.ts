/**
 * API backend Ali Motor di Neon Functions.
 *
 * - Autentikasi memakai Neon Auth (Managed Better Auth): JWT diverifikasi
 *   terhadap JWKS branch ini.
 * - Data utama (invoice, layanan) disimpan di Postgres.
 * - Setiap penulisan dicoba dicadangkan juga ke Google Apps Script (backup),
 *   tanpa menggagalkan permintaan jika backup gagal.
 */

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Pool } from 'pg';
import { attachDatabasePool, waitUntil } from '@neon/functions';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
attachDatabasePool(pool);

const JWKS = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL || ''));
// Managed Better Auth menandai `iss`/`aud` dengan *origin* dari base URL
// (https://host), bukan base URL lengkap yang berisi path (/neondb/auth).
const AUTH_BASE = process.env.NEON_AUTH_BASE_URL || '';
const ISSUER = AUTH_BASE ? new URL(AUTH_BASE).origin : '';
const ISSUERS = [ISSUER, AUTH_BASE, AUTH_BASE.replace(/\/$/, '')].filter((v, i, a) => v && a.indexOf(v) === i);
const SHEET_URL = process.env.SHEET_URL || '';

type Env = { Variables: { userId: string; email: string } };
const app = new Hono<Env>();

app.use(
  '*',
  cors({
    origin: '*', // API memakai Bearer token (bukan cookie), jadi aman tanpa kredensial
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    maxAge: 86400,
  })
);

app.get('/health', (c) => c.json({ ok: true }));

// ── Middleware autentikasi ──
app.use('/api/*', async (c, next) => {
  const token = (c.req.header('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return c.json({ error: 'unauthorized' }, 401);
  try {
    const { payload } = await jwtVerify(token, JWKS, { issuer: ISSUERS });
    c.set('userId', String(payload.sub || ''));
    c.set('email', String((payload as Record<string, unknown>).email || ''));
  } catch {
    return c.json({ error: 'unauthorized' }, 401);
  }
  await next();
});

// ── Backup ke Google Sheets (best-effort, berjalan setelah respons) ──
function backupToSheet(action: string, payload: unknown) {
  if (!SHEET_URL) return;
  waitUntil(
    fetch(SHEET_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, payload }),
    }).catch(() => undefined) as Promise<unknown>
  );
}

// ── Helper ──
async function getRole(userId: string): Promise<string | null> {
  const res = await pool.query('select role from app_users where user_id = $1', [userId]);
  return res.rows[0]?.role ?? null;
}

async function ensureUser(userId: string, email: string): Promise<string> {
  const existing = await pool.query('select role from app_users where user_id = $1', [userId]);
  if (existing.rows[0]) return existing.rows[0].role;
  // User pertama otomatis administrator, sisanya view-only.
  const count = await pool.query('select count(*)::int as n from app_users');
  const role = count.rows[0].n === 0 ? 'administrator' : 'view-only';
  const ins = await pool.query(
    `insert into app_users (user_id, email, role) values ($1, $2, $3)
     on conflict (user_id) do update set email = excluded.email
     returning role`,
    [userId, email, role]
  );
  return ins.rows[0].role;
}

const mapInvoice = (r: Record<string, any>) => ({
  id: r.id,
  customerName: r.customer_name,
  customerPhone: r.customer_phone,
  customerEmail: r.customer_email,
  vehiclePlate: r.vehicle_plate,
  vehicleModel: r.vehicle_model,
  vehicleKM: r.vehicle_km,
  date: r.date,
  status: r.status,
  items: r.items,
  notes: r.notes,
  discount: Number(r.discount),
  paymentMethod: r.payment_method,
  createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
});

const mapService = (r: Record<string, any>) => ({
  id: r.id,
  name: r.name,
  price: Number(r.price),
  category: r.category,
});

// ── Identitas & peran ──
app.get('/api/me', async (c) => {
  const userId = c.get('userId');
  const email = c.get('email');
  const role = await ensureUser(userId, email);
  return c.json({ userId, email, role });
});

// ── Invoices ──
app.get('/api/invoices', async (c) => {
  const res = await pool.query('select * from invoices order by created_at desc');
  return c.json(res.rows.map(mapInvoice));
});

app.put('/api/invoices/:id', async (c) => {
  const role = await getRole(c.get('userId'));
  if (role !== 'administrator') return c.json({ error: 'forbidden' }, 403);

  const body = await c.req.json<Record<string, any>>();
  const id = c.req.param('id');
  const res = await pool.query(
    `insert into invoices (id, customer_name, customer_phone, customer_email, vehicle_plate, vehicle_model, vehicle_km, date, status, items, notes, discount, payment_method, created_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14::timestamptz)
     on conflict (id) do update set
       customer_name = excluded.customer_name, customer_phone = excluded.customer_phone,
       customer_email = excluded.customer_email, vehicle_plate = excluded.vehicle_plate,
       vehicle_model = excluded.vehicle_model, vehicle_km = excluded.vehicle_km,
       date = excluded.date, status = excluded.status, items = excluded.items,
       notes = excluded.notes, discount = excluded.discount, payment_method = excluded.payment_method
     returning *`,
    [
      id,
      String(body.customerName ?? ''),
      String(body.customerPhone ?? ''),
      String(body.customerEmail ?? ''),
      String(body.vehiclePlate ?? ''),
      String(body.vehicleModel ?? ''),
      Number(body.vehicleKM ?? 0),
      String(body.date ?? ''),
      String(body.status ?? 'Belum Bayar'),
      JSON.stringify(Array.isArray(body.items) ? body.items : []),
      String(body.notes ?? ''),
      Number(body.discount ?? 0),
      String(body.paymentMethod ?? 'Tunai'),
      body.createdAt && !isNaN(new Date(body.createdAt).getTime()) ? new Date(body.createdAt).toISOString() : new Date().toISOString(),
    ]
  );
  const invoice = mapInvoice(res.rows[0]);
  backupToSheet('saveInvoice', { invoice, sendEmail: false });
  return c.json(invoice);
});

app.delete('/api/invoices/:id', async (c) => {
  const role = await getRole(c.get('userId'));
  if (role !== 'administrator') return c.json({ error: 'forbidden' }, 403);

  const id = c.req.param('id');
  await pool.query('delete from invoices where id = $1', [id]);
  backupToSheet('deleteInvoice', { id });
  return c.json({ ok: true });
});

// ── Layanan / suku cadang ──
app.get('/api/services', async (c) => {
  const res = await pool.query('select * from services order by created_at asc');
  return c.json(res.rows.map(mapService));
});

app.put('/api/services/:id', async (c) => {
  const role = await getRole(c.get('userId'));
  if (role !== 'administrator') return c.json({ error: 'forbidden' }, 403);

  const body = await c.req.json<Record<string, any>>();
  const id = c.req.param('id');
  const res = await pool.query(
    `insert into services (id, name, price, category) values ($1,$2,$3,$4)
     on conflict (id) do update set name = excluded.name, price = excluded.price, category = excluded.category
     returning *`,
    [id, String(body.name ?? ''), Number(body.price ?? 0), String(body.category ?? 'Jasa')]
  );
  const service = mapService(res.rows[0]);
  backupToSheet('saveService', service);
  return c.json(service);
});

app.delete('/api/services/:id', async (c) => {
  const role = await getRole(c.get('userId'));
  if (role !== 'administrator') return c.json({ error: 'forbidden' }, 403);

  const id = c.req.param('id');
  await pool.query('delete from services where id = $1', [id]);
  backupToSheet('deleteService', { id });
  return c.json({ ok: true });
});

export default app;
