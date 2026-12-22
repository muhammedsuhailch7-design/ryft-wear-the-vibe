-- Shipping fees come from public.site_settings (key 'shipping') instead of numbers written inside the order function.
-- Defaults match what the store charged before: free standard shipping above 999, standard 79, express 149.
-- Cash-on-delivery and Razorpay orders both go through submit_cod_order, so both follow the saved rules.
-- Safe to run more than once.

CREATE OR REPLACE FUNCTION public.shipping_for(subtotal integer, method text) RETURNS integer
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v jsonb; threshold integer:=999; standard_fee integer:=79; express_fee integer:=149;
BEGIN
SELECT value INTO v FROM public.site_settings WHERE key='shipping';
IF v IS NOT NULL AND jsonb_typeof(v)='object' THEN
IF coalesce(v->>'freeShippingThreshold','') ~ '^[0-9]{1,7}$' THEN threshold:=(v->>'freeShippingThreshold')::integer; END IF;
IF coalesce(v->>'standardShippingFee','') ~ '^[0-9]{1,5}$' THEN standard_fee:=(v->>'standardShippingFee')::integer; END IF;
IF coalesce(v->>'expressShippingFee','') ~ '^[0-9]{1,5}$' THEN express_fee:=(v->>'expressShippingFee')::integer; END IF;
END IF;
RETURN CASE WHEN method='express' THEN express_fee WHEN subtotal>threshold THEN 0 ELSE standard_fee END;
END; $$;
REVOKE EXECUTE ON FUNCTION public.shipping_for(integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.shipping_for(integer,text) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.submit_cod_order(request_id uuid,lines jsonb,shipping_address jsonb,delivery_method text,coupon_code text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); existing public.orders; p public.catalog; c public.coupons; line jsonb; items jsonb:='[]'; subtotal integer:=0; discount integer:=0; shipping integer; quantity integer; result public.orders; customer_email text;
BEGIN
IF uid IS NULL THEN RAISE EXCEPTION 'Sign in to place your order'; END IF;
PERFORM pg_advisory_xact_lock(hashtext(uid::text||request_id::text));
SELECT * INTO existing FROM public.orders o WHERE o.user_id=uid AND o.request_id=submit_cod_order.request_id;
IF FOUND THEN RETURN existing.data||jsonb_build_object('id',existing.id,'createdAt',existing.created_at); END IF;
IF jsonb_typeof(lines)<>'array' OR jsonb_array_length(lines)<1 OR jsonb_array_length(lines)>50 THEN RAISE EXCEPTION 'Invalid shopping bag'; END IF;
IF delivery_method NOT IN ('standard','express') THEN RAISE EXCEPTION 'Invalid delivery method'; END IF;
IF coalesce(shipping_address->>'name','')='' OR coalesce(shipping_address->>'address','')='' OR coalesce(shipping_address->>'city','')='' OR coalesce(shipping_address->>'state','')='' OR coalesce(shipping_address->>'pincode','') !~ '^[1-9][0-9]{5}$' OR coalesce(shipping_address->>'phone','') !~ '^[6-9][0-9]{9}$' THEN RAISE EXCEPTION 'Enter a complete Indian delivery address and valid phone number'; END IF;
FOR line IN SELECT value FROM jsonb_array_elements(lines) ORDER BY value->>'productId' LOOP
SELECT * INTO p FROM public.catalog WHERE id=line->>'productId' AND published FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Product unavailable'; END IF;
quantity:=(line->>'qty')::integer;
IF quantity IS NULL OR quantity<1 OR quantity>10 OR quantity>p.stock THEN RAISE EXCEPTION 'Requested quantity unavailable'; END IF;
IF NOT ((line->>'color')=ANY(p.colors)) OR (cardinality(p.sizes)>0 AND NOT (coalesce(line->>'size','')=ANY(p.sizes))) THEN RAISE EXCEPTION 'Choose a valid product colour and size'; END IF;
UPDATE public.catalog SET stock=stock-quantity WHERE id=p.id;
subtotal:=subtotal+p.price*quantity;
items:=items||jsonb_build_array(jsonb_build_object('productId',p.id,'name',p.name,'color',line->>'color','size',line->>'size','qty',quantity,'price',p.price));
END LOOP;
IF coupon_code IS NOT NULL AND coupon_code<>'' THEN
SELECT * INTO c FROM public.coupons WHERE code=upper(coupon_code) AND active AND (expires_at IS NULL OR expires_at>now());
IF NOT FOUND OR subtotal<c.min_order THEN RAISE EXCEPTION 'Coupon is unavailable or minimum spend not reached'; END IF;
discount:=least(subtotal,CASE WHEN c.type='percent' THEN round(subtotal*c.value/100.0)::integer ELSE c.value END);
END IF;
shipping:=public.shipping_for(subtotal,delivery_method);
SELECT email INTO customer_email FROM auth.users WHERE id=uid;
INSERT INTO public.orders(user_id,request_id,data) VALUES(uid,request_id,jsonb_build_object('status','Placed','history',jsonb_build_array(jsonb_build_object('status','Placed','date',now(),'note','Cash-on-delivery order received')),'items',items,'subtotal',subtotal,'shipping',shipping,'discount',discount,'couponCode',coupon_code,'total',subtotal-discount+shipping,'address',shipping_address,'customerName',shipping_address->>'name','customerPhone',shipping_address->>'phone','email',customer_email,'deliveryMethod',delivery_method,'payment','cod','etaFrom',now()+CASE WHEN delivery_method='express' THEN interval '1 day' ELSE interval '3 days' END,'etaTo',now()+CASE WHEN delivery_method='express' THEN interval '4 days' ELSE interval '8 days' END)) RETURNING * INTO result;
RETURN result.data||jsonb_build_object('id',result.id,'createdAt',result.created_at);
END; $$;

REVOKE EXECUTE ON FUNCTION public.submit_cod_order(uuid,jsonb,jsonb,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_cod_order(uuid,jsonb,jsonb,text,text) TO authenticated;

-- Check: the three rules in effect (999, 79, 149 until an admin changes them).
SELECT public.shipping_for(1000,'standard') AS free_above_threshold, public.shipping_for(999,'standard') AS standard_fee, public.shipping_for(500,'express') AS express_fee;
