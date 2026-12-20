-- =============================================================================
-- Gift Tree — Supabase Schema, Row Level Security (RLS), and Atomic RPCs
-- Run this entire file in the Supabase Dashboard -> SQL Editor.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

create table if not exists public.trees (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]{6,24}$'),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  unlock_at timestamptz not null,
  occasion text not null default 'christmas' check (
    occasion in ('christmas', 'new-year', 'custom')
  ),
  -- Supports curated preset IDs OR custom #RRGGBB hex colors.
  glaze text not null default 'sage-pine' check (
    glaze ~ '^#[0-9a-fA-F]{6}$' or glaze in (
      'blue-spruce', 'alpine-teal', 'sage-pine', 'royal-cobalt', 'winter-berry',
      'sugar-plum', 'frosted-mint', 'pearl-cream', 'champagne-gold',
      'blush-quartz', 'periwinkle', 'glacier-ice', 'warm-cocoa', 'midnight-ink'
    )
  ),
  topper text not null default 'star' check (
    topper in ('star', 'diamond', 'heart', 'moon', 'flower')
  ),
  lights text not null default 'twinkle' check (
    lights in ('warm', 'colorful', 'twinkle', 'cascade', 'frost', 'none')
  ),
  ornaments text not null default 'vintage' check (
    ornaments in ('vintage', 'glass', 'ceramic', 'candy', 'none')
  ),
  floor text not null default 'snow' check (
    floor in ('snow', 'skirt', 'plaster', 'wood')
  ),
  background text not null default 'twilight-stars' check (
    background in (
      'twilight-stars', 'aurora-sky', 'moonlight-blue',
      'rose-dusk', 'cozy-hearth', 'frost-morning'
    )
  ),
  created_at timestamptz not null default now()
);

-- Public wrapped-gift metadata ONLY. Never stores sender_name or message, so
-- even a buggy SELECT * on public.gifts cannot leak secret contents before unlock.
create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees(id) on delete cascade,
  style text not null check (style ~ '^[a-z0-9-]{2,64}$'),
  box_shape text not null default 'cube' check (
    box_shape in ('cube', 'tall', 'flat', 'hatbox', 'heart', 'pillow', 'hex')
  ),
  box_pattern text not null default 'polka' check (
    box_pattern in (
      'matte', 'glossy', 'metallic', 'holographic', 'polka', 'stripes',
      'tartan', 'snowflakes', 'chevron', 'stars', 'gingham', 'marble'
    )
  ),
  -- Supports curated preset IDs OR custom #RRGGBB hex colors.
  box_color text not null default 'cranberry' check (
    box_color ~ '^#[0-9a-fA-F]{6}$' or box_color in (
      'cranberry', 'mulberry', 'rose-gold', 'clementine', 'apricot', 'marigold',
      'blush', 'honey-pear', 'sage-mist', 'blue-spruce', 'fjord-teal', 'cobalt',
      'glacier', 'periwinkle', 'lilac', 'moon-silver', 'oat-cream', 'slate-night'
    )
  ),
  ribbon_color text not null default 'champagne' check (
    ribbon_color ~ '^#[0-9a-fA-F]{6}$' or ribbon_color in (
      'champagne', 'sun-gold', 'rose-gold', 'pearl', 'copper', 'frost-silver',
      'berry', 'emerald', 'cobalt', 'lilac-silk', 'obsidian'
    )
  ),
  sticker text not null default 'none' check (
    sticker in (
      'none', 'star', 'heart', 'snowflake', 'tree',
      'sparkle', 'moon', 'holly', 'cookie', 'firework', 'champagne', 'for-you'
    )
  ),
  slot_index integer not null check (slot_index >= 0 and slot_index < 200),
  created_at timestamptz not null default now(),
  constraint gifts_id_tree_unique unique (id, tree_id)
);

-- Secret time-locked contents. Composite FK guarantees tree_id always matches
-- the parent gift's tree_id, so RLS cannot be confused across trees.
create table if not exists public.gift_messages (
  gift_id uuid primary key,
  tree_id uuid not null,
  sender_name text check (
    sender_name is null or char_length(btrim(sender_name)) between 1 and 60
  ),
  message text not null check (char_length(btrim(message)) between 1 and 500),
  created_at timestamptz not null default now(),
  constraint gift_messages_gift_tree_fk
    foreign key (gift_id, tree_id)
    references public.gifts(id, tree_id)
    on delete cascade
);

-- Private owner edit tokens & human-friendly access codes (SHA-256 hashes only;
-- accessed only by service_role).
create table if not exists public.tree_owners (
  tree_id uuid primary key references public.trees(id) on delete cascade,
  owner_token_hash text not null,
  access_code_hash text unique,
  created_at timestamptz not null default now()
);

-- Private rate-limiter buckets (accessed only by service_role via RPC).
create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 0 check (count >= 0),
  window_expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists gifts_tree_id_slot_idx
  on public.gifts (tree_id, slot_index asc, created_at asc);

create index if not exists gift_messages_tree_id_idx
  on public.gift_messages (tree_id);

create index if not exists rate_limits_expires_at_idx
  on public.rate_limits (window_expires_at);

-- -----------------------------------------------------------------------------
-- 2. Security Helper Functions & RPCs
-- -----------------------------------------------------------------------------

create or replace function public.is_tree_unlocked(p_tree_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select t.unlock_at <= now() from public.trees t where t.id = p_tree_id),
    false
  );
$$;

-- Drop prior signatures when upgrading an existing database.
drop function if exists public.get_tree_by_slug(text);
create or replace function public.get_tree_by_slug(p_slug text)
returns table (
  id uuid,
  slug text,
  title text,
  unlock_at timestamptz,
  occasion text,
  glaze text,
  topper text,
  lights text,
  ornaments text,
  floor text,
  background text,
  created_at timestamptz,
  is_unlocked boolean,
  server_now timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    t.slug,
    t.title,
    t.unlock_at,
    t.occasion,
    t.glaze,
    t.topper,
    t.lights,
    t.ornaments,
    t.floor,
    t.background,
    t.created_at,
    (t.unlock_at <= now()) as is_unlocked,
    now() as server_now
  from public.trees t
  where t.slug = lower(btrim(p_slug))
  limit 1;
$$;

drop function if exists public.get_tree_gifts(text);
create or replace function public.get_tree_gifts(p_slug text)
returns table (
  id uuid,
  tree_id uuid,
  style text,
  box_shape text,
  box_pattern text,
  box_color text,
  ribbon_color text,
  sticker text,
  slot_index integer,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    g.id,
    g.tree_id,
    g.style,
    g.box_shape,
    g.box_pattern,
    g.box_color,
    g.ribbon_color,
    g.sticker,
    g.slot_index,
    g.created_at
  from public.gifts g
  inner join public.trees t on t.id = g.tree_id
  where t.slug = lower(btrim(p_slug))
  order by g.slot_index asc, g.created_at asc;
$$;

drop function if exists public.create_gift_with_message(
  uuid, text, text, text, text, text, text, text, integer
);
drop function if exists public.create_gift_with_message(
  uuid, text, text, text, text, text, text, text, text, integer
);
create or replace function public.create_gift_with_message(
  p_tree_id uuid,
  p_style text,
  p_box_shape text,
  p_box_pattern text,
  p_box_color text,
  p_ribbon_color text,
  p_sticker text,
  p_sender_name text,
  p_message text,
  p_max_gifts integer default 120
)
returns table (
  id uuid,
  tree_id uuid,
  style text,
  box_shape text,
  box_pattern text,
  box_color text,
  ribbon_color text,
  sticker text,
  slot_index integer,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_locked_tree_id uuid;
  v_next_slot integer;
  v_gift_count integer;
  v_clean_sender text;
  v_gift_id uuid;
  v_created_at timestamptz;
begin
  select t.id into v_locked_tree_id
  from public.trees t
  where t.id = p_tree_id
  for update;

  if v_locked_tree_id is null then
    raise exception 'TREE_NOT_FOUND' using errcode = 'P0002';
  end if;

  select count(*), coalesce(max(g.slot_index) + 1, 0)
  into v_gift_count, v_next_slot
  from public.gifts g
  where g.tree_id = v_locked_tree_id;

  if v_gift_count >= least(greatest(p_max_gifts, 1), 200) then
    raise exception 'TREE_FULL' using errcode = 'P0001';
  end if;

  v_clean_sender := nullif(btrim(coalesce(p_sender_name, '')), '');

  insert into public.gifts (
    tree_id,
    style,
    box_shape,
    box_pattern,
    box_color,
    ribbon_color,
    sticker,
    slot_index
  )
  values (
    v_locked_tree_id,
    p_style,
    p_box_shape,
    p_box_pattern,
    p_box_color,
    p_ribbon_color,
    coalesce(nullif(p_sticker, ''), 'none'),
    v_next_slot
  )
  returning public.gifts.id, public.gifts.created_at
  into v_gift_id, v_created_at;

  insert into public.gift_messages (gift_id, tree_id, sender_name, message)
  values (v_gift_id, v_locked_tree_id, v_clean_sender, btrim(p_message));

  return query
  select
    v_gift_id,
    v_locked_tree_id,
    p_style,
    p_box_shape,
    p_box_pattern,
    p_box_color,
    p_ribbon_color,
    coalesce(nullif(p_sticker, ''), 'none'),
    v_next_slot,
    v_created_at;
end;
$$;

create or replace function public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_new_count integer;
  v_expires timestamptz;
begin
  if random() < 0.02 then
    delete from public.rate_limits rl
    where rl.window_expires_at < v_now - interval '1 hour';
  end if;

  insert into public.rate_limits (key, count, window_expires_at, updated_at)
  values (
    p_key,
    1,
    v_now + make_interval(secs => greatest(p_window_seconds, 1)),
    v_now
  )
  on conflict (key) do update
  set
    count = case
      when public.rate_limits.window_expires_at <= v_now then 1
      else public.rate_limits.count + 1
    end,
    window_expires_at = case
      when public.rate_limits.window_expires_at <= v_now
        then v_now + make_interval(secs => greatest(p_window_seconds, 1))
      else public.rate_limits.window_expires_at
    end,
    updated_at = v_now
  returning public.rate_limits.count, public.rate_limits.window_expires_at
  into v_new_count, v_expires;

  return query
  select
    (v_new_count <= p_limit) as allowed,
    greatest(p_limit - v_new_count, 0) as remaining,
    greatest(ceil(extract(epoch from (v_expires - v_now)))::integer, 1) as retry_after_seconds;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Row Level Security & Least-Privilege Grants
-- -----------------------------------------------------------------------------

alter table public.trees enable row level security;
alter table public.trees force row level security;

alter table public.gifts enable row level security;
alter table public.gifts force row level security;

alter table public.gift_messages enable row level security;
alter table public.gift_messages force row level security;

alter table public.rate_limits enable row level security;
alter table public.rate_limits force row level security;

alter table public.tree_owners enable row level security;
alter table public.tree_owners force row level security;

revoke all on table public.trees from public, anon, authenticated;
revoke all on table public.gifts from public, anon, authenticated;
revoke all on table public.gift_messages from public, anon, authenticated;
revoke all on table public.rate_limits from public, anon, authenticated;
revoke all on table public.tree_owners from public, anon, authenticated;

grant select (gift_id, tree_id, sender_name, message, created_at)
  on table public.gift_messages to anon, authenticated;

drop policy if exists "gift_messages_read_after_unlock" on public.gift_messages;
create policy "gift_messages_read_after_unlock"
  on public.gift_messages
  for select
  to anon, authenticated
  using (public.is_tree_unlocked(tree_id));

revoke execute on function public.is_tree_unlocked(uuid) from public;
grant execute on function public.is_tree_unlocked(uuid) to anon, authenticated, service_role;

revoke execute on function public.get_tree_by_slug(text) from public;
grant execute on function public.get_tree_by_slug(text) to anon, authenticated, service_role;

revoke execute on function public.get_tree_gifts(text) from public;
grant execute on function public.get_tree_gifts(text) to anon, authenticated, service_role;

revoke execute on function public.create_gift_with_message(
  uuid, text, text, text, text, text, text, text, text, integer
) from public, anon, authenticated;
grant execute on function public.create_gift_with_message(
  uuid, text, text, text, text, text, text, text, text, integer
) to service_role;

revoke execute on function public.check_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer)
  to service_role;
