-- Способы получения: продавец явно включает самовывоз и доставку и задаёт стоимость доставки.
-- delivery_fee: null = «по договорённости», 0 = бесплатно, число = фиксированная стоимость.
-- Стоимость доставки показывается покупателю до ввода адреса и не входит в сумму заказа, которую считает сервер.
alter table public.shops
  add column pickup_enabled boolean not null default true,
  add column delivery_enabled boolean not null default true,
  add column delivery_fee integer check (delivery_fee is null or delivery_fee between 0 and 1000000),
  add constraint shops_fulfillment_check check (pickup_enabled or delivery_enabled or booking_mode);

grant update(pickup_enabled, delivery_enabled, delivery_fee) on public.shops to authenticated;

-- Сервер не принимает способ получения, который продавец отключил, даже если покупатель обошёл интерфейс.
-- Триггер, а не правка create_order: сама функция не меняется. Запись к мастеру (booking_mode) способов не выбирает.
create function private.guard_order_fulfillment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  select pickup_enabled, delivery_enabled, booking_mode into s from public.shops where id = new.shop_id;
  if not found or s.booking_mode then return new; end if;
  if new.address = 'Самовывоз' then
    if not s.pickup_enabled then raise exception 'fulfillment not available'; end if;
  elsif not s.delivery_enabled then
    raise exception 'fulfillment not available';
  end if;
  return new;
end $$;
create trigger orders_fulfillment_guard before insert on public.orders
  for each row execute function private.guard_order_fulfillment();
