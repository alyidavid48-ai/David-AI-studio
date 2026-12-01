-- DAVID AI STUDIO image generation v1.
-- Apply ONLY to the separate development Supabase project before enabling Vercel Preview.
-- The generated-images bucket is private; clients receive short-lived signed download URLs.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('generated-images', 'generated-images', false, 10485760, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- A retry with the same idempotency key must not run the paid provider request twice.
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
  if p_count <> 1 or p_idempotency_key is null or length(p_idempotency_key) < 8 then
    raise exception 'invalid_reservation_request';
  end if;

  select id into v_reservation_id
  from public.image_generation_reservations
  where user_id = p_user_id and idempotency_key = p_idempotency_key;
  if v_reservation_id is not null then
    raise exception 'duplicate_idempotency_key';
  end if;

  insert into public.image_generation_usage(user_id, usage_date)
  values (p_user_id, p_usage_date)
  on conflict (user_id, usage_date) do nothing;

  update public.image_generation_usage
  set reserved_images = reserved_images + 1, updated_at = now()
  where user_id = p_user_id and usage_date = p_usage_date
    and successful_images + reserved_images + 1 <= 6;
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then return null; end if;

  insert into public.image_generation_reservations(user_id, usage_date, reserved_count, idempotency_key)
  values (p_user_id, p_usage_date, 1, p_idempotency_key)
  returning id into v_reservation_id;
  return v_reservation_id;
end;
$$;

revoke all on function public.reserve_image_generation(uuid,date,integer,text) from public, anon, authenticated;
revoke all on function public.finalize_image_generation(uuid,integer) from public, anon, authenticated;
revoke all on function public.release_image_generation(uuid) from public, anon, authenticated;
grant execute on function public.reserve_image_generation(uuid,date,integer,text) to service_role;
grant execute on function public.finalize_image_generation(uuid,integer) to service_role;
grant execute on function public.release_image_generation(uuid) to service_role;
