-- Public asset shelf. Rows exist only while an owner has published them.
-- Private uploads never land here. Listing also requires an active Creator Pro plan.

create table if not exists creator_plans (
  user_id text primary key,
  status text not null default 'free',
  updated_at timestamptz not null default now(),
  constraint creator_plans_status_chk check (status in ('free', 'pro'))
);

create table if not exists shared_assets (
  id text primary key,
  user_id text not null,
  local_id text not null,
  kind text not null,
  name text not null,
  mime text not null,
  data_b64 text not null,
  byte_len integer not null,
  created_at timestamptz not null default now(),
  constraint shared_assets_owner_local unique (user_id, local_id),
  constraint shared_assets_kind_chk check (kind in ('character', 'outfit', 'expression', 'pose', 'background', 'prop'))
);

create index if not exists shared_assets_user_idx on shared_assets (user_id);
