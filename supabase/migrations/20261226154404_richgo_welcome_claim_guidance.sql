create or replace function private.send_richgo_welcome_message()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_admin_id uuid; v_thread_id uuid;
begin
 if new.role='admin' then return new;end if;
 select p.id into v_admin_id from public.profiles p where p.role='admin' order by p.created_at asc limit 1;
 if v_admin_id is null then return new;end if;
 insert into public.inbox_threads(user_id,subject,thread_type,created_by) values(new.id,'Welcome to RichGo','support',v_admin_id) returning id into v_thread_id;
 insert into public.inbox_messages(thread_id,sender_id,body) values(v_thread_id,v_admin_id,'Welcome to RichGo! Choose a paid photo or video task, read its instructions, and create your own original version. Tap Recreate to upload it for review. In your Profile, Pending means wait for admin approval. After approval, tap Claim to add the confirmed reward to your Wallet. Free posts do not pay rewards. Install the app and use Chat with RichGo to request your one-time $1 install bonus; our team verifies each request before approval. Need help? Reply in Chat. — RichGo Admin Team');
 return new;
end $$;