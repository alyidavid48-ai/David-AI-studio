-- DAVID AI STUDIO PostgreSQL/Supabase schema draft.
-- REVIEW BEFORE APPLYING TO ANY DATABASE. This file is not wired to the Worker yet.
-- Apply only to a separate DEVELOPMENT database/project, never production by default.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_interface text not null default '1.0' check (preferred_interface in ('1.0','2.0')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','admin','member','viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  project_type text not null default 'general',
  status text not null default 'active',
  brief jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_revisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  revision_number integer not null,
  snapshot jsonb not null,
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(project_id, revision_number)
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null default 'New conversation',
  interface_mode text not null default '1.0' check (interface_mode in ('1.0','2.0')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant','tool')),
  content text not null default '',
  modality text not null default 'text',
  provider text,
  model text,
  status text not null default 'complete' check (status in ('streaming','complete','interrupted','failed')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  storage_key text not null unique,
  file_name text not null,
  mime_type text not null,
  byte_size bigint not null check (byte_size >= 0),
  checksum_sha256 text,
  visibility text not null default 'private' check (visibility in ('private','workspace')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.memory_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  scope text not null check (scope in ('project','conversation','preference')),
  content jsonb not null,
  source_message_id uuid references public.messages(id) on delete set null,
  confidence numeric(4,3),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  conversation_id uuid references public.conversations(id) on delete set null,
  agent_key text not null,
  request jsonb not null,
  plan jsonb not null default '[]'::jsonb,
  status text not null default 'planned' check (status in ('planned','awaiting_approval','queued','running','succeeded','partial','failed','cancelled')),
  result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  agent_run_id uuid references public.agent_runs(id) on delete cascade,
  action_type text not null,
  action_summary text not null,
  estimated_cost numeric(12,4),
  currency text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','expired','executed')),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  job_type text not null,
  status text not null default 'created' check (status in ('created','awaiting_approval','queued','running','succeeded','partial','failed','cancelled')),
  idempotency_key text,
  progress integer not null default 0 check (progress between 0 and 100),
  error_code text,
  error_message text,
  output_asset_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, idempotency_key)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  notes text,
  due_at timestamptz,
  recurrence_rule text,
  status text not null default 'open' check (status in ('open','in_progress','done','cancelled')),
  notification_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.device_permissions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null,
  permission_key text not null,
  enabled boolean not null default false,
  granted_at timestamptz,
  revoked_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  unique(owner_id, device_id, permission_key)
);

create table if not exists public.device_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null,
  event_type text not null,
  measurement jsonb not null,
  evidence_type text not null check (evidence_type in ('measured','inferred','unavailable')),
  captured_at timestamptz not null default now()
);

create table if not exists public.action_audit_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  device_id text,
  action_type text not null,
  action_summary text not null,
  permission_key text,
  confirmation_id uuid references public.approvals(id) on delete set null,
  result text not null check (result in ('succeeded','failed','cancelled','denied')),
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  target_type text,
  target_id text,
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Successful-image quota is measured per user and Africa/Kigali calendar date.
create table if not exists public.image_generation_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  successful_images integer not null default 0 check (successful_images between 0 and 6),
  reserved_images integer not null default 0 check (reserved_images between 0 and 6),
  updated_at timestamptz not null default now(),
  primary key(user_id, usage_date),
  check (successful_images + reserved_images <= 6)
);

create table if not exists public.image_generation_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  reserved_count integer not null check (reserved_count between 1 and 6),
  successful_count integer not null default 0 check (successful_count between 0 and 6),
  idempotency_key text not null,
  status text not null default 'reserved' check (status in ('reserved','finalized','released')),
  created_at timestamptz not null default now(),
  finalized_at timestamptz,
  unique(user_id, idempotency_key)
);

create index if not exists idx_projects_owner_updated on public.projects(owner_id, updated_at desc);
create index if not exists idx_conversations_owner_updated on public.conversations(owner_id, updated_at desc);
create index if not exists idx_messages_conversation_created on public.messages(conversation_id, created_at);
create index if not exists idx_assets_owner_created on public.assets(owner_id, created_at desc);
create index if not exists idx_jobs_owner_created on public.jobs(owner_id, created_at desc);
create index if not exists idx_tasks_owner_due on public.tasks(owner_id, due_at);
create index if not exists idx_device_events_owner_time on public.device_events(owner_id, captured_at desc);

-- RLS is enabled for user-owned tables. Policies are intentionally explicit.
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.project_revisions enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.assets enable row level security;
alter table public.memory_items enable row level security;
alter table public.agent_runs enable row level security;
alter table public.approvals enable row level security;
alter table public.jobs enable row level security;
alter table public.tasks enable row level security;
alter table public.device_permissions enable row level security;
alter table public.device_events enable row level security;
alter table public.action_audit_events enable row level security;
alter table public.audit_events enable row level security;
alter table public.image_generation_usage enable row level security;
alter table public.image_generation_reservations enable row level security;

create policy profiles_self_select on public.profiles for select using (id = auth.uid());
create policy profiles_self_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy workspaces_owner_all on public.workspaces for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy workspace_members_self_select on public.workspace_members for select using (user_id = auth.uid());
create policy projects_owner_all on public.projects for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy revisions_project_owner_select on public.project_revisions for select using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));
create policy conversations_owner_all on public.conversations for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy messages_owner_all on public.messages for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy assets_owner_all on public.assets for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy memory_owner_all on public.memory_items for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy agent_runs_owner_all on public.agent_runs for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy approvals_owner_all on public.approvals for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy jobs_owner_all on public.jobs for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy tasks_owner_all on public.tasks for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy device_permissions_owner_all on public.device_permissions for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy device_events_owner_select on public.device_events for select using (owner_id = auth.uid());
create policy action_audit_owner_select on public.action_audit_events for select using (owner_id = auth.uid());
create policy audit_events_owner_select on public.audit_events for select using (owner_id = auth.uid());
create policy image_usage_owner_select on public.image_generation_usage for select using (user_id = auth.uid());
create policy image_reservations_owner_select on public.image_generation_reservations for select using (user_id = auth.uid());

-- Atomic reservation function. Call only from a trusted backend after validating the Supabase access token.
create or replace function public.reserve_image_generation(
  p_user_id uuid,
  p_usage_date date,
  p_count integer,
  p_idempotency_key text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reservation_id uuid;
  v_updated integer;
begin
  if p_count < 1 or p_count > 6 or p_idempotency_key is null or length(p_idempotency_key) < 8 then
    raise exception 'invalid_reservation_request';
  end if;

  select id into v_reservation_id
  from public.image_generation_reservations
  where user_id = p_user_id and idempotency_key = p_idempotency_key;
  if v_reservation_id is not null then
    return v_reservation_id;
  end if;

  insert into public.image_generation_usage(user_id, usage_date)
  values (p_user_id, p_usage_date)
  on conflict (user_id, usage_date) do nothing;

  update public.image_generation_usage
  set reserved_images = reserved_images + p_count, updated_at = now()
  where user_id = p_user_id and usage_date = p_usage_date
    and successful_images + reserved_images + p_count <= 6;
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    return null;
  end if;

  insert into public.image_generation_reservations(user_id, usage_date, reserved_count, idempotency_key)
  values (p_user_id, p_usage_date, p_count, p_idempotency_key)
  returning id into v_reservation_id;
  return v_reservation_id;
end;
$$;

create or replace function public.finalize_image_generation(
  p_reservation_id uuid,
  p_successful_count integer
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reservation public.image_generation_reservations%rowtype;
begin
  select * into v_reservation
  from public.image_generation_reservations
  where id = p_reservation_id
  for update;
  if not found or v_reservation.status <> 'reserved' then return false; end if;
  if p_successful_count < 0 or p_successful_count > v_reservation.reserved_count then
    raise exception 'invalid_successful_count';
  end if;

  update public.image_generation_usage
  set reserved_images = greatest(0, reserved_images - v_reservation.reserved_count),
      successful_images = successful_images + p_successful_count,
      updated_at = now()
  where user_id = v_reservation.user_id and usage_date = v_reservation.usage_date;

  update public.image_generation_reservations
  set successful_count = p_successful_count, status = 'finalized', finalized_at = now()
  where id = p_reservation_id;
  return true;
end;
$$;

create or replace function public.release_image_generation(p_reservation_id uuid) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reservation public.image_generation_reservations%rowtype;
begin
  select * into v_reservation
  from public.image_generation_reservations
  where id = p_reservation_id
  for update;
  if not found or v_reservation.status <> 'reserved' then return false; end if;

  update public.image_generation_usage
  set reserved_images = greatest(0, reserved_images - v_reservation.reserved_count), updated_at = now()
  where user_id = v_reservation.user_id and usage_date = v_reservation.usage_date;

  update public.image_generation_reservations
  set status = 'released', finalized_at = now()
  where id = p_reservation_id;
  return true;
end;
$$;

-- Do not grant these quota functions to anon/authenticated clients.
revoke all on function public.reserve_image_generation(uuid,date,integer,text) from public, anon, authenticated;
revoke all on function public.finalize_image_generation(uuid,integer) from public, anon, authenticated;
revoke all on function public.release_image_generation(uuid) from public, anon, authenticated;
-- Grant execute to service_role only after reviewing the deployment's Supabase role model.
-- grant execute on function public.reserve_image_generation(uuid,date,integer,text) to service_role;
-- grant execute on function public.finalize_image_generation(uuid,integer) to service_role;
-- grant execute on function public.release_image_generation(uuid) to service_role;
