-- NexAi daily limits. Only signed-in, active members can use it.
create table if not exists nexform.ai_use (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  n integer not null default 0,
  primary key (user_id, day)
);
alter table nexform.ai_use enable row level security;
revoke all on nexform.ai_use from public, anon, authenticated;

create or replace function public.nf_ai(p_take boolean default false) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare u uuid := nexform.need_member(); d date := (now() at time zone 'Asia/Kuwait')::date; mine int; every int;
  each_max constant int := 20; all_max constant int := 60;
begin
  if p_take then
    perform pg_advisory_xact_lock(hashtext('nexform.ai_use'));
  end if;
  select coalesce(sum(n) filter (where user_id = u), 0), coalesce(sum(n), 0) into mine, every from nexform.ai_use where day = d;
  if p_take then
    if mine >= each_max or every >= all_max then return jsonb_build_object('ok', false, 'left', 0); end if;
    insert into nexform.ai_use as a values (u, d, 1) on conflict (user_id, day) do update set n = a.n + 1;
    mine := mine + 1; every := every + 1;
    delete from nexform.ai_use where day < d - 60;
  end if;
  return jsonb_build_object('ok', true, 'left', greatest(0, least(each_max - mine, all_max - every)));
end $$;
revoke all on function public.nf_ai(boolean) from public, anon;
grant execute on function public.nf_ai(boolean) to authenticated;
