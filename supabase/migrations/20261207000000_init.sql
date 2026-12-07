-- Shaty.Store — начальная схема (SPEC.md §8–9).
-- Применяется один раз: Supabase Studio → SQL Editor, либо `supabase db push`.

-- ─── products ───────────────────────────────────────────────────────────────
create table if not exists public.products (
  id              uuid primary key default gen_random_uuid(),
  title           text        not null check (char_length(title) between 2 and 100),
  description     text        check (description is null or char_length(description) <= 1000),
  price           numeric(10,2) not null check (price > 0),
  discount_price  numeric(10,2) check (discount_price is null or (discount_price > 0 and discount_price < price)),
  sizes           text[]      not null
                  check (cardinality(sizes) > 0
                         and sizes <@ array['XS','S','M','L','XL','XXL','One size']::text[]),
  category        text        not null
                  check (category in ('pants','shorts','jackets','tshirts','hats','longsleeves')),
  main_image_url  text        not null,
  gallery_urls    text[]      not null default '{}' check (cardinality(gallery_urls) <= 6),
  is_active       boolean     not null default true,
  created_at      timestamptz not null default now()
);

create index if not exists products_active_created_idx
  on public.products (created_at desc) where is_active;

-- ─── orders ─────────────────────────────────────────────────────────────────
create table if not exists public.orders (
  id                  uuid primary key default gen_random_uuid(),
  customer_name       text not null check (char_length(customer_name) between 2 and 60),
  phone               text not null check (phone ~ '^\+380\d{9}$'),
  email               text,
  city                text not null,
  nova_poshta_branch  text not null,
  comment             text check (comment is null or char_length(comment) <= 500),
  items               jsonb not null,   -- снимок: [{product_id, title, size, qty, price}]
  total               numeric(10,2) not null check (total >= 0),
  created_at          timestamptz not null default now()
);

create index if not exists orders_created_idx on public.orders (created_at desc);

-- ─── bot_sessions (служебная, FSM Telegram-бота) ────────────────────────────
create table if not exists public.bot_sessions (
  chat_id     bigint primary key,
  step        text not null,
  draft       jsonb not null default '{}',
  updated_at  timestamptz not null default now()
);

-- ─── RLS ────────────────────────────────────────────────────────────────────
-- service_role обходит RLS, поэтому для бота и submit-order политики не нужны.
alter table public.products     enable row level security;
alter table public.orders       enable row level security;
alter table public.bot_sessions enable row level security;

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select
  to anon, authenticated
  using (is_active = true);

-- orders и bot_sessions: политик нет → anon/authenticated не имеют доступа.

-- ─── Права Data API ─────────────────────────────────────────────────────────
-- Проект создан с выключенным «Grant API access to new tables automatically»,
-- поэтому доступ выдаём явно: anon/authenticated — только чтение products.
revoke all on public.products, public.orders, public.bot_sessions from anon, authenticated;
grant select on public.products to anon, authenticated;
grant all on public.products, public.orders, public.bot_sessions to service_role;

-- ─── Storage: публичный бакет для фото товаров ─────────────────────────────
-- Публичный бакет отдаёт файлы по публичному URL без политик.
-- Запись — только service_role (политик на insert/update/delete для anon нет).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
