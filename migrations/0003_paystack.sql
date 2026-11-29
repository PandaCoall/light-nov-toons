-- Paystack is the only way a plan becomes pro once the secret key is set.
-- paid_until is the access window. A missing or past date is free.

alter table creator_plans add column if not exists paid_until timestamptz;
alter table creator_plans add column if not exists paystack_reference text;
alter table creator_plans add column if not exists paystack_subscription text;
alter table creator_plans add column if not exists paystack_email_token text;

create table if not exists paystack_payments (
  reference text primary key,
  user_id text not null,
  amount integer not null,
  currency text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create index if not exists paystack_payments_user_idx on paystack_payments (user_id);
