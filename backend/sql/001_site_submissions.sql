create table if not exists public.site_submissions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('contact', 'internship', 'expert-callback')),
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.site_submissions enable row level security;

revoke all on public.site_submissions from anon, authenticated;
grant all on public.site_submissions to service_role;
