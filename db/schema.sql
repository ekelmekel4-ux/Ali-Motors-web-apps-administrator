-- Skema database Ali Motor (Neon Postgres)
-- Diterapkan ke branch production: br-shy-resonance-bih81bqi

create table if not exists services (
  id          text primary key,
  name        text not null,
  price       numeric(12, 2) not null default 0,
  category    text not null default 'Jasa' check (category in ('Jasa', 'Suku Cadang')),
  created_at  timestamptz not null default now()
);

create table if not exists invoices (
  id             text primary key,
  customer_name  text not null default '',
  customer_phone text not null default '',
  customer_email text not null default '',
  vehicle_plate  text not null default '',
  vehicle_model  text not null default '',
  vehicle_km     integer not null default 0,
  date           text not null default '',
  status         text not null default 'Belum Bayar' check (status in ('Lunas', 'Belum Bayar', 'Terlambat')),
  items          jsonb not null default '[]'::jsonb,
  notes          text not null default '',
  discount       numeric(12, 2) not null default 0,
  payment_method text not null default 'Tunai' check (payment_method in ('Tunai', 'Transfer', 'QRIS', 'Kartu')),
  created_at     timestamptz not null default now()
);

-- Peran pengguna aplikasi (administrator / view-only), terhubung ke user Neon Auth.
create table if not exists app_users (
  user_id    text primary key,
  email      text not null default '',
  role       text not null default 'view-only' check (role in ('administrator', 'view-only')),
  created_at timestamptz not null default now()
);

create index if not exists invoices_created_at_idx on invoices (created_at desc);
create index if not exists invoices_status_idx on invoices (status);
