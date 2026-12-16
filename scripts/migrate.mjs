// Ma'lumotlar bazasi jadvallarini yaratadi (har deployda avtomatik ishlaydi).
import postgres from "postgres";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] DATABASE_URL yo'q — migratsiya o'tkazib yuborildi");
  process.exit(0);
}
const isLocal = /localhost|127\.0\.0\.1/.test(url);
const sql = postgres(url, { ssl: isLocal ? false : "require", max: 1, onnotice: () => {} });

const steps = [
  `create table if not exists users (
    id bigserial primary key,
    tg_id bigint unique,
    phone text unique,
    name text,
    lang text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists shops (
    id bigserial primary key,
    name text not null,
    address text,
    phone text,
    owner_user_id bigint references users(id),
    paid_until date not null,
    blocked boolean not null default false,
    is_demo boolean not null default false,
    settings jsonb not null default '{}'::jsonb,
    last_active_at timestamptz not null default now(),
    created_at timestamptz not null default now()
  )`,
  `create table if not exists members (
    id bigserial primary key,
    shop_id bigint not null references shops(id) on delete cascade,
    user_id bigint not null references users(id),
    role text not null,
    perms jsonb not null default '{}'::jsonb,
    active boolean not null default true,
    display_name text,
    created_at timestamptz not null default now(),
    unique (shop_id, user_id)
  )`,
  `create table if not exists invites (
    token text primary key,
    shop_id bigint not null references shops(id) on delete cascade,
    role text not null default 'seller',
    perms jsonb not null default '{}'::jsonb,
    created_by bigint,
    used_by bigint,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists images (
    id bigserial primary key,
    shop_id bigint not null,
    mime text not null,
    data bytea not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists customers (
    id bigserial primary key,
    shop_id bigint not null references shops(id) on delete cascade,
    name text not null,
    phone text,
    village text,
    landmark text,
    note text,
    photo_id bigint,
    credit_limit numeric(16,2),
    trust_manual text,
    trust_auto text not null default 'green',
    lang text not null default 'kaa',
    tg_chat_id bigint,
    link_token text unique,
    use_count int not null default 0,
    last_used_at timestamptz,
    is_demo boolean not null default false,
    deleted_at timestamptz,
    deleted_by bigint,
    created_by bigint,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists customers_shop_idx on customers(shop_id)`,
  `create index if not exists customers_chat_idx on customers(tg_chat_id)`,
  `create table if not exists debts (
    id bigserial primary key,
    shop_id bigint not null references shops(id) on delete cascade,
    customer_id bigint not null references customers(id) on delete cascade,
    currency text not null default 'UZS',
    amount numeric(16,2) not null,
    items jsonb,
    note text,
    receipt_photo_id bigint,
    given_at timestamptz not null default now(),
    confirm_status text not null default 'none',
    confirmed_at timestamptz,
    created_by bigint,
    deleted_at timestamptz,
    deleted_by bigint,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists debts_shop_idx on debts(shop_id)`,
  `create index if not exists debts_customer_idx on debts(customer_id)`,
  `create table if not exists installments (
    id bigserial primary key,
    debt_id bigint not null references debts(id) on delete cascade,
    shop_id bigint not null,
    customer_id bigint not null,
    seq int not null default 1,
    due_date date not null,
    amount numeric(16,2) not null,
    paid numeric(16,2) not null default 0,
    reminder_stage int,
    reminded_at date
  )`,
  `create index if not exists inst_shop_idx on installments(shop_id, due_date)`,
  `create index if not exists inst_debt_idx on installments(debt_id)`,
  `create table if not exists payments (
    id bigserial primary key,
    shop_id bigint not null references shops(id) on delete cascade,
    customer_id bigint not null references customers(id) on delete cascade,
    currency text not null default 'UZS',
    amount numeric(16,2) not null,
    method text not null default 'cash',
    note text,
    paid_at timestamptz not null default now(),
    created_by bigint,
    deleted_at timestamptz,
    deleted_by bigint,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists payments_shop_idx on payments(shop_id)`,
  `create table if not exists allocations (
    id bigserial primary key,
    payment_id bigint not null references payments(id) on delete cascade,
    installment_id bigint not null references installments(id) on delete cascade,
    amount numeric(16,2) not null
  )`,
  `create index if not exists alloc_payment_idx on allocations(payment_id)`,
  `create table if not exists suppliers (
    id bigserial primary key,
    shop_id bigint not null references shops(id) on delete cascade,
    name text not null,
    phone text,
    note text,
    deleted_at timestamptz,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists supplier_debts (
    id bigserial primary key,
    shop_id bigint not null references shops(id) on delete cascade,
    supplier_id bigint not null references suppliers(id) on delete cascade,
    currency text not null default 'UZS',
    amount numeric(16,2) not null,
    paid numeric(16,2) not null default 0,
    due_date date not null,
    note text,
    reminder_stage int,
    created_by bigint,
    deleted_at timestamptz,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists supplier_payments (
    id bigserial primary key,
    shop_id bigint not null,
    supplier_debt_id bigint not null references supplier_debts(id) on delete cascade,
    amount numeric(16,2) not null,
    method text not null default 'cash',
    paid_at timestamptz not null default now(),
    created_by bigint
  )`,
  `create table if not exists audit_log (
    id bigserial primary key,
    shop_id bigint,
    user_id bigint,
    action text not null,
    entity text not null,
    entity_id bigint,
    details jsonb,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists audit_shop_idx on audit_log(shop_id, created_at desc)`,
  `create table if not exists login_codes (
    id bigserial primary key,
    user_id bigint not null,
    code text not null,
    attempts int not null default 0,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists reminders_log (
    id bigserial primary key,
    shop_id bigint,
    customer_id bigint,
    kind text not null,
    ok boolean not null default true,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists sub_payments (
    id bigserial primary key,
    shop_id bigint not null references shops(id) on delete cascade,
    months int not null,
    amount numeric(16,2) not null,
    paid_until date not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists kv (
    key text primary key,
    value jsonb not null
  )`,
];

try {
  for (const s of steps) await sql.unsafe(s);
  console.log("[migrate] OK");
} catch (e) {
  console.error("[migrate] XATO:", e.message);
  process.exit(1);
} finally {
  await sql.end();
}
