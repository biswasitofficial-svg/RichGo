begin;
create or replace function private.richgo_admin_member_contact(p_user_id uuid)
returns table(email text,phone text) language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not private.is_richgo_admin() then raise exception 'Admin access required' using errcode='42501';end if;
 return query select u.email::text,u.phone::text from auth.users u join public.profiles p on p.id=u.id where u.id=p_user_id and p.role='user';
end $$;
revoke execute on function private.richgo_admin_member_contact(uuid) from public,anon;
grant execute on function private.richgo_admin_member_contact(uuid) to authenticated;
create or replace function public.richgo_admin_member_contact(p_user_id uuid)
returns table(email text,phone text) language sql stable security invoker set search_path='' as $$select * from private.richgo_admin_member_contact(p_user_id)$$;
revoke execute on function public.richgo_admin_member_contact(uuid) from public,anon;
grant execute on function public.richgo_admin_member_contact(uuid) to authenticated;
commit;