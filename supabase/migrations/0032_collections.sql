-- Подборки: продавец собирает товары в список («Новинки», «Подарки до 10 000 ₸») и делится короткой ссылкой
-- для Stories и WhatsApp. Подборка публична, как и витрина, поэтому читать её может любой.
-- Хранится только список товаров: цены и наличие витрина берёт актуальные.

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10) check (code ~ '^[a-f0-9]{10}$'),
  title text not null check (char_length(btrim(title)) between 1 and 60),
  product_ids uuid[] not null check (cardinality(product_ids) between 1 and 50),
  created_at timestamptz not null default now()
);
create index collections_shop_idx on public.collections(shop_id, created_at desc);

alter table public.collections enable row level security;
create policy "collections_public_read" on public.collections for select using (true);
create policy "collections_owner_write" on public.collections for all to authenticated
  using (public.owns_shop(shop_id)) with check (public.owns_shop(shop_id));
revoke all on public.collections from anon, authenticated;
grant select on public.collections to anon, authenticated;
grant insert, update, delete on public.collections to authenticated;

-- Не больше 20 подборок на магазин: остальное похоже на мусор или перебор.
create function private.guard_collection_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.shops where id = new.shop_id for update;
  if (select count(*) from public.collections where shop_id = new.shop_id) >= 20 then
    raise exception 'collection limit';
  end if;
  return new;
end $$;
create trigger collection_limit before insert on public.collections
  for each row execute function private.guard_collection_limit();
