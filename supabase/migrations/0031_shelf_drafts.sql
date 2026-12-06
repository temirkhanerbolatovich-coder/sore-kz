-- Черновик «Фото полки» в кабинете: продавец может закрыть страницу и вернуться к тем же карточкам.
-- Один черновик на магазин. Файлы (снимок и вырезки) остаются в Storage, пока на них ссылается живой черновик:
-- старше 14 дней черновик считается брошенным, приложение его удаляет, а уборка фото перестаёт его учитывать.

create table public.shelf_drafts (
  shop_id uuid primary key references public.shops(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) < 200000),
  updated_at timestamptz not null default now()
);
alter table public.shelf_drafts enable row level security;
create policy "shelf_drafts_owner" on public.shelf_drafts for all to authenticated
  using (public.owns_shop(shop_id)) with check (public.owns_shop(shop_id));
revoke all on public.shelf_drafts from anon;
grant select, insert, update, delete on public.shelf_drafts to authenticated;

create or replace function public.storage_orphan_photos(p_min_age interval default interval '24 hours', p_limit integer default 1000)
returns table(name text)
language sql stable security definer set search_path = '' as $$
  with refs as (
    select p.photo_url as url from public.products p
    union all select p.source_photo_url from public.products p
    union all select s.avatar_url from public.shops s
    union all select d.payload->>'source_photo_url' from public.bot_drafts d
    union all
    select i->>'photo_url'
    from public.bot_drafts d
    cross join lateral jsonb_array_elements(case when jsonb_typeof(d.payload->'items') = 'array' then d.payload->'items' else '[]'::jsonb end) i
    union all select d.payload->>'source_photo_url' from public.shelf_drafts d where d.updated_at > now() - interval '14 days'
    union all
    select i->>'photoUrl'
    from public.shelf_drafts d
    cross join lateral jsonb_array_elements(case when jsonb_typeof(d.payload->'items') = 'array' then d.payload->'items' else '[]'::jsonb end) i
    where d.updated_at > now() - interval '14 days'
  ),
  used as (
    select substring(url from '/storage/v1/object/public/product-photos/([^?#]+)') as path from refs where url is not null
  ),
  keep as (
    select path from used where path is not null
    union
    select regexp_replace(path, '\.[^./]+$', '_s.jpg') from used where path is not null
  )
  select o.name
  from storage.objects o
  where o.bucket_id = 'product-photos'
    and o.created_at < now() - greatest(p_min_age, interval '1 hour')
    and not exists (select 1 from keep k where k.path = o.name)
  order by o.created_at
  limit greatest(1, least(coalesce(p_limit, 1000), 1000));
$$;
revoke all on function public.storage_orphan_photos(interval, integer) from public, anon, authenticated;
grant execute on function public.storage_orphan_photos(interval, integer) to service_role;
