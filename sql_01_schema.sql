-- ============================================================
-- Time Traveler — Supabase 建表 SQL
-- 專案：mddclulpbknmksilsqmt
-- 執行方式：Supabase Dashboard → SQL Editor → 貼上 → Run
-- ⚠️ 手機版：每次貼新的 SQL 前，務必先清空輸入框
-- ============================================================

-- ------------------------------------------------------------
-- 0. 擴充
-- ------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 1. profiles：會員資料（對應 auth.users）
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  display_name text,
  phone       text,
  is_owner    boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_self_select" on public.profiles;
create policy "profiles_self_select" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- 新用戶註冊時自動建立 profile
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 2. 店長判斷函式
-- ------------------------------------------------------------
create or replace function public.sow_is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_owner = true
  );
$$;

-- ------------------------------------------------------------
-- 3. categories：服務分類
-- ------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text not null,
  description text,
  icon        text,
  sort_order  int not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read" on public.categories
  for select using (active = true or public.sow_is_owner());

drop policy if exists "categories_owner_write" on public.categories;
create policy "categories_owner_write" on public.categories
  for all using (public.sow_is_owner()) with check (public.sow_is_owner());

-- ------------------------------------------------------------
-- 4. products：商品
-- ------------------------------------------------------------
create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid references public.categories(id) on delete set null,
  sku           text unique,
  name          text not null,
  subtitle      text,
  description   text,
  price         numeric(10,2) not null default 0,
  compare_price numeric(10,2),
  unit          text default '件',
  cover_url     text,
  gallery       jsonb default '[]'::jsonb,
  tags          jsonb default '[]'::jsonb,
  stock         int,
  delivery_type text not null default 'manual',  -- manual | instant | file
  file_url      text,
  featured      boolean not null default false,
  published     boolean not null default true,
  sort_order    int not null default 0,
  sales         int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_published on public.products(published, sort_order);

alter table public.products enable row level security;

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
  for select using (published = true or public.sow_is_owner());

drop policy if exists "products_owner_write" on public.products;
create policy "products_owner_write" on public.products
  for all using (public.sow_is_owner()) with check (public.sow_is_owner());

-- ----------------------------------���-------------------------
-- 5. orders：訂單
-- ------------------------------------------------------------
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  order_no      text unique not null,
  user_id       uuid references auth.users(id) on delete set null,
  customer_name text,
  email         text not null,
  phone         text,
  contact_line  text,
  note          text,
  subtotal      numeric(10,2) not null default 0,
  discount      numeric(10,2) not null default 0,
  total         numeric(10,2) not null default 0,
  status        text not null default 'pending',
                -- pending 待付款 | paid 已付款 | delivered 已交付 | cancelled 已取消
  payment_method text default 'manual',
  payment_note  text,
  admin_note    text,
  delivered_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status, created_at desc);
create index if not exists idx_orders_email on public.orders(email);

alter table public.orders enable row level security;

-- 會員可看自己的訂單
drop policy if exists "orders_self_select" on public.orders;
create policy "orders_self_select" on public.orders
  for select using (auth.uid() = user_id);

-- 店長可看全部、可改全部
drop policy if exists "orders_owner_all" on public.orders;
create policy "orders_owner_all" on public.orders
  for all using (public.sow_is_owner()) with check (public.sow_is_owner());

-- ------------------------------------------------------------
-- 6. order_items：訂單明細
-- ------------------------------------------------------------
create table if not exists public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  product_id  uuid references public.products(id) on delete set null,
  name        text not null,
  price       numeric(10,2) not null default 0,
  qty         int not null default 1,
  spec        text,
  delivered   boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists idx_items_order on public.order_items(order_id);

alter table public.order_items enable row level security;

drop policy if exists "items_self_select" on public.order_items;
create policy "items_self_select" on public.order_items
  for select using (
    exists (select 1 from public.orders o
            where o.id = order_id and o.user_id = auth.uid())
  );

drop policy if exists "items_owner_all" on public.order_items;
create policy "items_owner_all" on public.order_items
  for all using (public.sow_is_owner()) with check (public.sow_is_owner());

-- ------------------------------------------------------------
-- 7. inquiries：詢價 / 聯絡表單
-- ------------------------------------------------------------
create table if not exists public.inquiries (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  contact    text not null,
  service    text,
  budget     text,
  message    text,
  status     text not null default 'new',  -- new | read | replied | closed
  created_at timestamptz not null default now()
);

alter table public.inquiries enable row level security;

drop policy if exists "inquiries_owner_read" on public.inquiries;
create policy "inquiries_owner_read" on public.inquiries
  for select using (public.sow_is_owner());

drop policy if exists "inquiries_owner_write" on public.inquiries;
create policy "inquiries_owner_write" on public.inquiries
  for update using (public.sow_is_owner()) with check (public.sow_is_owner());

drop policy if exists "inquiries_owner_delete" on public.inquiries;
create policy "inquiries_owner_delete" on public.inquiries
  for delete using (public.sow_is_owner());

-- ------------------------------------------------------------
-- 8. app_settings：站台設定（單列）
-- ------------------------------------------------------------
create table if not exists public.app_settings (
  id            int primary key default 1 check (id = 1),
  brand_name    text default 'Time Traveler',
  tagline       text,
  contact_line  text,
  contact_email text,
  payment_info  text,
  announcement  text,
  owner_user_id uuid,
  updated_at    timestamptz not null default now()
);

alter table public.app_settings enable row level security;

drop policy if exists "settings_public_read" on public.app_settings;
create policy "settings_public_read" on public.app_settings
  for select using (true);

drop policy if exists "settings_owner_write" on public.app_settings;
create policy "settings_owner_write" on public.app_settings
  for all using (public.sow_is_owner()) with check (public.sow_is_owner());

insert into public.app_settings (id, brand_name, tagline, contact_line, contact_email, payment_info)
values (1, 'Time Traveler',
        '繁瑣的註冊、驗證與建置，交給懂流程的人處理 — 全程人工，交付前逐項檢查。',
        '@898vpmwu',
        '',
        '人工對帳：下單後由專人確認金額與付款方式，確認付款後才開始處理。')
on conflict (id) do nothing;

-- ============================================================
-- 9. RPC：匿名訪客下單（不暴露表權限）
-- ============================================================
create or replace function public.place_order(
  p_items       jsonb,      -- [{"product_id":"uuid","qty":1,"spec":"..."}]
  p_email       text,
  p_name        text default null,
  p_phone       text default null,
  p_contact     text default null,
  p_note        text default null,
  p_pay_method  text default 'manual'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id  uuid;
  v_order_no  text;
  v_subtotal  numeric(10,2) := 0;
  v_item      jsonb;
  v_pid       uuid;
  v_qty       int;
  v_price     numeric(10,2);
  v_pname     text;
  v_spec      text;
  v_count     int := 0;
begin
  if p_email is null or length(trim(p_email)) < 5 then
    raise exception 'EMAIL_REQUIRED';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;

  -- 產生訂單號：TT + yymmdd + 4 碼隨機
  v_order_no := 'TT' || to_char(now(), 'YYMMDD') || upper(substr(md5(random()::text), 1, 4));

  insert into public.orders
    (order_no, user_id, customer_name, email, phone, contact_line, note, status, payment_method)
  values
    (v_order_no, auth.uid(), p_name, trim(p_email), p_phone, p_contact, p_note, 'pending', p_pay_method)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_pid := (v_item->>'product_id')::uuid;
    v_qty := greatest(1, coalesce((v_item->>'qty')::int, 1));
    v_spec := v_item->>'spec';

    select name, price into v_pname, v_price
    from public.products
    where id = v_pid and published = true;

    if v_pname is null then
      continue;
    end if;

    insert into public.order_items (order_id, product_id, name, price, qty, spec)
    values (v_order_id, v_pid, v_pname, v_price, v_qty, v_spec);

    v_subtotal := v_subtotal + (v_price * v_qty);
    v_count := v_count + 1;
  end loop;

  if v_count = 0 then
    delete from public.orders where id = v_order_id;
    raise exception 'NO_VALID_ITEMS';
  end if;

  update public.orders
    set subtotal = v_subtotal, total = v_subtotal
    where id = v_order_id;

  return jsonb_build_object(
    'ok', true,
    'order_id', v_order_id,
    'order_no', v_order_no,
    'total', v_subtotal,
    'items', v_count
  );
end;
$$;

grant execute on function public.place_order(jsonb, text, text, text, text, text, text) to anon, authenticated;

--- 補充：後台讀寫需要的表級權限（authenticated 角色）
grant usage on schema public to anon, authenticated, service_role;
grant select on public.app_settings, public.categories, public.products to anon, authenticated;
grant select, insert, update, delete on
  public.categories, public.products, public.orders, public.order_items,
  public.inquiries, public.app_settings to authenticated;
grant select, update on public.profiles to authenticated;
grant all on public.categories, public.products, public.orders, public.order_items,
  public.inquiries, public.app_settings, public.profiles to service_role;

-- ============================================================
-- 10. RPC：詢價送出
-- ============================================================
create or replace function public.submit_inquiry(
  p_name    text,
  p_contact text,
  p_service text default null,
  p_budget  text default null,
  p_message text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if p_contact is null or length(trim(p_contact)) < 3 then
    raise exception 'CONTACT_REQUIRED';
  end if;

  insert into public.inquiries (name, contact, service, budget, message)
  values (coalesce(nullif(trim(p_name),''),'訪客'), trim(p_contact), p_service, p_budget, p_message)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

grant execute on function public.submit_inquiry(text, text, text, text, text) to anon, authenticated;

-- ============================================================
-- 11. RPC：我的訂單（會員）
-- ============================================================
create or replace function public.my_orders()
returns table (
  id uuid, order_no text, total numeric, status text,
  created_at timestamptz, items jsonb
)
language sql
stable
security definer
set search_path = public
as $$
  select o.id, o.order_no, o.total, o.status, o.created_at,
    coalesce(
      (select jsonb_agg(jsonb_build_object(
          'name', i.name, 'price', i.price, 'qty', i.qty, 'spec', i.spec, 'delivered', i.delivered
        ))
       from public.order_items i where i.order_id = o.id),
      '[]'::jsonb
    ) as items
  from public.orders o
  where o.user_id = auth.uid()
  order by o.created_at desc;
$$;

grant execute on function public.my_orders() to authenticated;

-- ============================================================
-- 12. 更新時間戳
-- ============================================================
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_products_touch on public.products;
create trigger trg_products_touch before update on public.products
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_orders_touch on public.orders;
create trigger trg_orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- ============================================================
-- 13. 種子資料：6 大分類
-- ============================================================
insert into public.categories (slug, name, description, icon, sort_order) values
  ('account',   '帳號與驗證',   '註冊代辦、身分驗證、帳號解鎖申訴', 'shield',   1),
  ('ready',     '成品號',       '軟體帳號、遊戲起始號、換綁、會員開通', 'box',      2),
  ('purchase',  '代購服務',     '海外平台、限定商品、需要當地付款的品項', 'cart',     3),
  ('web',       '網站建置',     '靜態形象頁、全棧電商站', 'monitor',  4),
  ('app',       'App 製作',     'iOS / Android 應用程式開發', 'phone',    5),
  ('growth',    '數據與流量',   '粉絲成長、觀看次數、播放量', 'chart',    6)
on conflict (slug) do nothing;

-- ============================================================
-- 完成。回到 Dashboard → Authentication → Users 建立你的店長帳號，
-- 然後執行 02 檔案（把 is_owner 設為 true）。
-- ============================================================
