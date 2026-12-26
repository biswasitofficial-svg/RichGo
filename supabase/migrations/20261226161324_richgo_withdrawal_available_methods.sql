create or replace function private.richgo_request_withdrawal_adjusted(p_amount numeric,p_payment_method text,p_account_number text)
returns public.withdrawal_requests language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_request public.withdrawal_requests;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000';end if;
 if p_amount is null or p_amount<=0 or p_amount>9999999999.99 or p_amount<>round(p_amount,2) then raise exception 'Enter a valid withdrawal amount' using errcode='22023';end if;
 if p_payment_method not in ('bkash','payoneer','swift') or p_payment_method is null then raise exception 'Unsupported payment method' using errcode='22023';end if;
 if length(trim(coalesce(p_account_number,'')))<5 then raise exception 'Enter valid payment account details' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text,0));
 if p_amount>private.richgo_wallet_available_impl(v_user) then raise exception 'Insufficient available balance' using errcode='22023';end if;
 insert into public.withdrawal_requests(user_id,amount,currency,payment_method,account_number,status) values(v_user,p_amount,'USD',p_payment_method,trim(p_account_number),'pending') returning * into v_request;
 return v_request;
end $$;
