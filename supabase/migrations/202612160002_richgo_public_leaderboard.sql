-- Public-facing, privacy-conscious RichGo creator leaderboard.
-- Exposes aggregate USD rewards only; never returns email addresses or user IDs.
create or replace function public.richgo_public_leaderboard()
returns table (
  display_name text,
  total_earned numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    case
      when nullif(trim(p.full_name), '') is null then 'Creator'
      else split_part(trim(p.full_name), ' ', 1) ||
        case
          when array_length(regexp_split_to_array(trim(p.full_name), '\s+'), 1) > 1
            then ' ' || left(split_part(trim(p.full_name), ' ', 2), 1) || '.'
          else ''
        end
    end as display_name,
    sum(e.amount)::numeric(12,2) as total_earned
  from public.earnings e
  join public.profiles p on p.id = e.user_id
  where e.currency = 'USD'
    and e.status in ('available', 'paid')
    and p.role = 'user'
  group by p.id, p.full_name
  having sum(e.amount) > 0
  order by total_earned desc, display_name asc
  limit 100;
$$;

revoke all on function public.richgo_public_leaderboard() from public, anon;
grant execute on function public.richgo_public_leaderboard() to authenticated;
