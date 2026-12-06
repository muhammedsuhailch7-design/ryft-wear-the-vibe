ALTER TABLE public.orders ADD COLUMN razorpay_order_id text UNIQUE, ADD COLUMN payment_creation_token uuid, ADD COLUMN payment_creation_until timestamptz;
CREATE FUNCTION public.prepare_razorpay_order(request_id uuid,lines jsonb,shipping_address jsonb,delivery_method text,coupon_code text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); existing public.orders; result jsonb;
BEGIN
IF uid IS NULL THEN RAISE EXCEPTION 'Sign in to place your order'; END IF;
PERFORM pg_advisory_xact_lock(hashtext(uid::text||request_id::text));
SELECT * INTO existing FROM public.orders o WHERE o.user_id=uid AND o.request_id=prepare_razorpay_order.request_id;
IF FOUND THEN
IF existing.data->>'payment' <> 'razorpay' THEN RAISE EXCEPTION 'This checkout was already submitted as cash on delivery'; END IF;
RETURN existing.data||jsonb_build_object('id',existing.id,'createdAt',existing.created_at);
END IF;
result:=public.submit_cod_order(request_id,lines,shipping_address,delivery_method,coupon_code);
UPDATE public.orders SET data=data||jsonb_build_object('payment','razorpay','paymentStatus','pending','status','Pending payment','history','[]'::jsonb) WHERE id=result->>'id' RETURNING data||jsonb_build_object('id',id,'createdAt',created_at) INTO result;
RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.prepare_razorpay_order(uuid,jsonb,jsonb,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.prepare_razorpay_order(uuid,jsonb,jsonb,text,text) TO authenticated;
CREATE FUNCTION public.claim_razorpay_creation(order_id text, token uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
UPDATE public.orders SET payment_creation_token=token,payment_creation_until=now()+interval '60 seconds' WHERE id=order_id AND razorpay_order_id IS NULL AND data->>'paymentStatus'='pending' AND (payment_creation_until IS NULL OR payment_creation_until<now());
RETURN FOUND;
END; $$;
REVOKE ALL ON FUNCTION public.claim_razorpay_creation(text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_razorpay_creation(text,uuid) TO service_role;
CREATE FUNCTION public.attach_razorpay_order(order_id text, token uuid, provider_id text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
UPDATE public.orders SET razorpay_order_id=provider_id,payment_creation_token=NULL,payment_creation_until=NULL WHERE id=order_id AND payment_creation_token=token AND razorpay_order_id IS NULL;
RETURN FOUND;
END; $$;
REVOKE ALL ON FUNCTION public.attach_razorpay_order(text,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.attach_razorpay_order(text,uuid,text) TO service_role;
CREATE FUNCTION public.mark_razorpay_paid(order_id text,provider_id text,paid_paise integer,is_test boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
UPDATE public.orders SET data=data||jsonb_build_object('paymentStatus','paid','paymentTestMode',is_test,'status','Placed','history',jsonb_build_array(jsonb_build_object('status','Placed','date',now(),'note',CASE WHEN is_test THEN 'Razorpay test payment verified — no real money collected' ELSE 'Razorpay payment verified' END))) WHERE id=order_id AND razorpay_order_id=provider_id AND data->>'paymentStatus'='pending' AND (data->>'total')::integer*100=paid_paise;
RETURN FOUND;
END; $$;
REVOKE ALL ON FUNCTION public.mark_razorpay_paid(text,text,integer,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mark_razorpay_paid(text,text,integer,boolean) TO service_role;