-- Build 09: account-backed conversation history support.
-- Apply AFTER 001_core_schema.sql, to a DEVELOPMENT Supabase project only.

-- Create a profile row automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Let signed-in users create their own profile row if missing (self only).
drop policy if exists profiles_self_insert on public.profiles;
create policy profiles_self_insert on public.profiles
  for insert with check (id = auth.uid());

-- Keep message content bounded so a client cannot store unbounded text.
alter table public.messages drop constraint if exists messages_content_len;
alter table public.messages add constraint messages_content_len check (char_length(content) <= 100000);
alter table public.conversations drop constraint if exists conversations_title_len;
alter table public.conversations add constraint conversations_title_len check (char_length(title) <= 200);
