revoke all on function public.handle_richgo_new_user() from public, anon, authenticated;
revoke all on function public.is_richgo_admin() from public, anon;
grant execute on function public.is_richgo_admin() to authenticated;
