begin;

alter table public.company_billing add column stripe_livemode boolean;

-- Existing Stripe references predate the Live rollout.
update public.company_billing
set stripe_livemode = false
where stripe_customer_id is not null
   or stripe_subscription_id is not null
   or checkout_session_id is not null;

create function public.claim_company_checkout(p_company_id uuid, p_user_id uuid, p_livemode boolean)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_lease jsonb;
  v_billing public.company_billing;
begin
  if p_livemode is null then raise exception 'Stripe environment required'; end if;
  v_lease := public.claim_company_checkout(p_company_id, p_user_id);
  if v_lease is null then return null; end if;

  -- The existing claim holds the row lock until this transaction commits.
  select * into v_billing from public.company_billing where company_id = p_company_id;
  if (v_billing.stripe_customer_id is not null or v_billing.stripe_subscription_id is not null
      or v_billing.checkout_session_id is not null)
     and coalesce(v_billing.stripe_livemode, false) <> p_livemode then
    update public.company_billing set checkout_lock = null, checkout_lock_until = null
      where company_id = p_company_id;
    return jsonb_build_object('wrongEnvironment', true);
  end if;

  update public.company_billing set stripe_livemode = p_livemode where company_id = p_company_id;
  return v_lease;
end;
$$;

create function public.claim_stripe_billing_sync(p_customer_id text, p_livemode boolean)
returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_livemode is null then raise exception 'Stripe environment required'; end if;
  perform 1 from public.company_billing
    where stripe_customer_id = p_customer_id and coalesce(stripe_livemode, false) = p_livemode
    for update;
  if not found then return jsonb_build_object('unknown', true); end if;
  return public.claim_stripe_billing_sync(p_customer_id);
end;
$$;

revoke all on function public.claim_company_checkout(uuid, uuid, boolean),
  public.claim_stripe_billing_sync(text, boolean) from public, anon, authenticated;
grant execute on function public.claim_company_checkout(uuid, uuid, boolean),
  public.claim_stripe_billing_sync(text, boolean) to service_role;

commit;
