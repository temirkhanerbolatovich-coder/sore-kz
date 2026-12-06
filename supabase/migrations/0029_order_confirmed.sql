-- Подтверждение заказа продавцом: new (заявка) -> confirmed (принят продавцом) -> done (выполнен).
-- Остальные переходы работают как раньше; подтвердить выполненный или отменённый заказ нельзя.
-- Подтверждение в SÖRE не означает, что сообщение в WhatsApp отправлено или прочитано.

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('new', 'confirmed', 'done', 'cancelled'));

create function public.guard_order_status() returns trigger language plpgsql set search_path = '' as $$
begin
  -- Подтвердить можно только заявку, которая ещё не выполнена и не отменена.
  -- Остальные переходы работают как раньше (в том числе возврат в new).
  if new.status = 'confirmed' and old.status in ('done', 'cancelled') then
    raise exception 'invalid order status transition: % -> %', old.status, new.status;
  end if;
  return new;
end $$;
create trigger guard_order_status before update of status on public.orders
  for each row execute function public.guard_order_status();
