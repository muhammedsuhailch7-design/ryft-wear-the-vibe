-- Sales report (filtered, paged, with totals), returns and refunds, for store owners only.
-- Returns and refunds are stored inside orders.data as "returns" and "refunds" lists.
-- Refunds here are RECORDS of money you have already sent back (in Razorpay, UPI, cash or bank); they do not move money.
-- Every function checks that the caller is an admin. Safe to run more than once.

-- ---------------------------------------------------------------------------------------------
-- Sales report
-- ---------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_sales_report(
  p_from timestamptz DEFAULT NULL, p_to timestamptz DEFAULT NULL,
  p_payment text DEFAULT NULL,          -- 'cod' | 'online'
  p_payment_status text DEFAULT NULL,   -- 'paid' | 'pending' | 'cod_collected' | 'cod_to_collect' | 'cancelled'
  p_status text DEFAULT NULL,           -- an order status, e.g. 'Delivered'
  p_delivery text DEFAULT NULL,         -- 'standard' | 'express'
  p_coupon text DEFAULT NULL,           -- 'with' | 'without'
  p_search text DEFAULT NULL,           -- order id, customer name, phone or email
  p_include_test boolean DEFAULT false, -- include Razorpay test-mode payments
  p_limit integer DEFAULT 25, p_offset integer DEFAULT 0
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb; page_size integer; skip_rows integer;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Store owners only'; END IF;
page_size:=least(greatest(coalesce(p_limit,25),0),1000);
skip_rows:=greatest(coalesce(p_offset,0),0);
WITH base AS (
  SELECT o.id, o.created_at, o.data AS d,
    coalesce(o.data->>'status','') AS status,
    coalesce(o.data->>'payment','') AS payment,
    coalesce(o.data->>'paymentStatus','') AS pay_status,
    coalesce(o.data->>'deliveryMethod','') AS delivery,
    coalesce(o.data->>'couponCode','') AS coupon,
    coalesce(o.data->>'customerName','') AS customer,
    coalesce(o.data->>'customerPhone','') AS phone,
    coalesce(o.data->>'email','') AS email,
    coalesce((o.data->>'subtotal')::integer,0) AS subtotal,
    coalesce((o.data->>'discount')::integer,0) AS discount,
    coalesce((o.data->>'shipping')::integer,0) AS shipping,
    coalesce((o.data->>'total')::integer,0) AS total,
    coalesce((o.data->>'paymentTestMode')::boolean,false) AS is_test,
    CASE WHEN jsonb_typeof(o.data->'items')='array' THEN o.data->'items' ELSE '[]'::jsonb END AS items,
    CASE WHEN jsonb_typeof(o.data->'returns')='array' THEN o.data->'returns' ELSE '[]'::jsonb END AS returns,
    CASE WHEN jsonb_typeof(o.data->'refunds')='array' THEN o.data->'refunds' ELSE '[]'::jsonb END AS refunds
  FROM public.orders o
), calc AS (
  SELECT b.*,
    (b.status NOT IN ('Cancelled','Pending payment')) AS is_sale,
    coalesce((SELECT sum((r->>'amount')::integer) FROM jsonb_array_elements(b.refunds) AS t(r)),0) AS refunded,
    coalesce((SELECT sum((i->>'qty')::integer) FROM jsonb_array_elements(b.items) AS t(i)),0) AS item_count,
    CASE
      WHEN EXISTS (SELECT 1 FROM jsonb_array_elements(b.returns) AS t(r) WHERE r->>'status'='requested') THEN 'requested'
      WHEN EXISTS (SELECT 1 FROM jsonb_array_elements(b.returns) AS t(r) WHERE r->>'status'='received') THEN 'received'
      WHEN EXISTS (SELECT 1 FROM jsonb_array_elements(b.returns) AS t(r) WHERE r->>'status'='rejected') THEN 'rejected'
      ELSE 'none' END AS return_state,
    CASE
      WHEN b.payment='razorpay' AND b.pay_status='paid' THEN 'paid'
      WHEN b.payment='razorpay' THEN 'pending'
      WHEN b.status='Cancelled' THEN 'cancelled'
      WHEN b.status='Delivered' THEN 'cod_collected'
      ELSE 'cod_to_collect' END AS payment_state
  FROM base b
), f AS (
  SELECT c.*,
    CASE WHEN c.payment_state IN ('paid','cod_collected') THEN c.total ELSE 0 END AS cash_in,
    CASE WHEN c.payment_state='cod_to_collect' THEN c.total ELSE 0 END AS cod_pending
  FROM calc c
  WHERE (p_from IS NULL OR c.created_at>=p_from)
    AND (p_to IS NULL OR c.created_at<p_to)
    AND (coalesce(p_payment,'')='' OR (p_payment='cod' AND c.payment='cod') OR (p_payment='online' AND c.payment<>'cod'))
    AND (coalesce(p_payment_status,'')='' OR c.payment_state=p_payment_status)
    AND (coalesce(p_status,'')='' OR c.status=p_status)
    AND (coalesce(p_delivery,'')='' OR c.delivery=p_delivery)
    AND (coalesce(p_coupon,'')='' OR (p_coupon='with' AND c.coupon<>'') OR (p_coupon='without' AND c.coupon=''))
    AND (coalesce(p_include_test,false) OR NOT c.is_test)
    AND (coalesce(p_search,'')='' OR strpos(lower(c.id),lower(p_search))>0 OR strpos(lower(c.customer),lower(p_search))>0
         OR strpos(lower(c.phone),lower(p_search))>0 OR strpos(lower(c.email),lower(p_search))>0)
), s AS (
  SELECT
    count(*) AS orders,
    count(*) FILTER (WHERE is_sale) AS sale_orders,
    count(*) FILTER (WHERE status='Cancelled') AS cancelled_orders,
    count(*) FILTER (WHERE status='Pending payment') AS pending_payment_orders,
    coalesce(sum(subtotal) FILTER (WHERE is_sale),0) AS subtotal,
    coalesce(sum(discount) FILTER (WHERE is_sale),0) AS discounts,
    coalesce(sum(shipping) FILTER (WHERE is_sale),0) AS shipping,
    coalesce(sum(total) FILTER (WHERE is_sale),0) AS sales,
    coalesce(sum(refunded),0) AS refunds,
    coalesce(sum(refunded) FILTER (WHERE is_sale),0) AS refunds_on_sales,
    coalesce(sum(cash_in),0) AS cash_in,
    coalesce(sum(cod_pending),0) AS cod_to_collect,
    count(*) FILTER (WHERE return_state='requested') AS open_returns
  FROM f
)
SELECT jsonb_build_object(
  'summary', (SELECT jsonb_build_object(
      'orders',orders,'saleOrders',sale_orders,'cancelledOrders',cancelled_orders,'pendingPaymentOrders',pending_payment_orders,
      'subtotal',subtotal,'discounts',discounts,'shipping',shipping,'sales',sales,
      'refunds',refunds,'netSales',sales-refunds_on_sales,
      'cashIn',cash_in,'netCash',cash_in-refunds,'codToCollect',cod_to_collect,'openReturns',open_returns) FROM s),
  'rows', (SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id',id,'createdAt',created_at,'customer',customer,'phone',phone,'itemCount',item_count,
      'payment',payment,'paymentState',payment_state,'status',status,'delivery',delivery,
      'subtotal',subtotal,'discount',discount,'shipping',shipping,'total',total,'coupon',coupon,
      'refunded',refunded,'returnState',return_state,'test',is_test) ORDER BY created_at DESC, id),'[]'::jsonb)
    FROM (SELECT * FROM f ORDER BY created_at DESC, id LIMIT page_size OFFSET skip_rows) page)
) INTO result;
RETURN result;
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_sales_report(timestamptz,timestamptz,text,text,text,text,text,text,boolean,integer,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_sales_report(timestamptz,timestamptz,text,text,text,text,text,text,boolean,integer,integer) TO authenticated;

-- ---------------------------------------------------------------------------------------------
-- Returns
-- ---------------------------------------------------------------------------------------------
-- Record a return for items of an order. status 'requested' (customer asked) or 'received' (items are back).
-- With p_restock the returned items go back into stock when they are received.
CREATE OR REPLACE FUNCTION public.admin_add_order_return(
  p_order text, p_items jsonb, p_reason text, p_status text, p_restock boolean DEFAULT false, p_note text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.orders; it jsonb; line jsonb; qty integer; ordered integer; already integer; items_out jsonb:='[]'; ret jsonb; restocked boolean:=false; existing jsonb;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Store owners only'; END IF;
IF p_status NOT IN ('requested','received') THEN RAISE EXCEPTION 'Invalid return status'; END IF;
SELECT * INTO o FROM public.orders WHERE id=p_order FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
IF coalesce(o.data->>'status','') IN ('Pending payment','Cancelled') THEN RAISE EXCEPTION 'Returns are only for confirmed orders'; END IF;
IF jsonb_typeof(p_items)<>'array' OR jsonb_array_length(p_items)<1 THEN RAISE EXCEPTION 'Choose at least one item to return'; END IF;
existing:=CASE WHEN jsonb_typeof(o.data->'returns')='array' THEN o.data->'returns' ELSE '[]'::jsonb END;
FOR it IN SELECT value FROM jsonb_array_elements(p_items) LOOP
  qty:=(it->>'qty')::integer;
  IF qty IS NULL OR qty<1 THEN RAISE EXCEPTION 'Return quantity must be at least 1'; END IF;
  SELECT t.i INTO line FROM jsonb_array_elements(o.data->'items') AS t(i)
    WHERE t.i->>'productId'=it->>'productId' AND coalesce(t.i->>'color','')=coalesce(it->>'color','') AND coalesce(t.i->>'size','')=coalesce(it->>'size','') LIMIT 1;
  IF line IS NULL THEN RAISE EXCEPTION 'An item is not part of this order'; END IF;
  SELECT coalesce(sum((t.i->>'qty')::integer),0) INTO ordered FROM jsonb_array_elements(o.data->'items') AS t(i)
    WHERE t.i->>'productId'=it->>'productId' AND coalesce(t.i->>'color','')=coalesce(it->>'color','') AND coalesce(t.i->>'size','')=coalesce(it->>'size','');
  SELECT coalesce(sum((xi.xv->>'qty')::integer),0) INTO already FROM jsonb_array_elements(existing) AS r(rv), jsonb_array_elements(r.rv->'items') AS xi(xv)
    WHERE r.rv->>'status'<>'rejected' AND xi.xv->>'productId'=it->>'productId' AND coalesce(xi.xv->>'color','')=coalesce(it->>'color','') AND coalesce(xi.xv->>'size','')=coalesce(it->>'size','');
  -- the same line may also appear twice in this request
  already:=already+coalesce((SELECT sum((y->>'qty')::integer) FROM jsonb_array_elements(items_out) AS t(y)
    WHERE y->>'productId'=it->>'productId' AND coalesce(y->>'color','')=coalesce(it->>'color','') AND coalesce(y->>'size','')=coalesce(it->>'size','')),0);
  IF qty>ordered-already THEN RAISE EXCEPTION 'Return quantity is more than what is left to return'; END IF;
  items_out:=items_out||jsonb_build_array(jsonb_build_object('productId',line->>'productId','name',line->>'name','color',line->>'color','size',line->>'size','qty',qty,'price',(line->>'price')::integer));
END LOOP;
IF p_status='received' AND coalesce(p_restock,false) THEN
  FOR it IN SELECT value FROM jsonb_array_elements(items_out) LOOP
    UPDATE public.catalog SET stock=stock+(it->>'qty')::integer WHERE id=it->>'productId';
  END LOOP;
  restocked:=true;
END IF;
ret:=jsonb_build_object('id','ret-'||substr(replace(gen_random_uuid()::text,'-',''),1,8),'date',now(),'status',p_status,'reason',left(coalesce(p_reason,''),300),'note',left(coalesce(p_note,''),300),'items',items_out,'restocked',restocked);
UPDATE public.orders SET data=jsonb_set(data,'{returns}',existing||jsonb_build_array(ret)) WHERE id=p_order RETURNING * INTO o;
RETURN o.data||jsonb_build_object('id',o.id,'createdAt',o.created_at);
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_add_order_return(text,jsonb,text,text,boolean,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_add_order_return(text,jsonb,text,text,boolean,text) TO authenticated;

-- Move a requested return to 'received' (optionally putting the items back in stock) or 'rejected'.
CREATE OR REPLACE FUNCTION public.admin_set_return_status(p_order text, p_return_id text, p_status text, p_restock boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.orders; arr jsonb; target jsonb; it jsonb; restocked boolean:=false; updated jsonb;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Store owners only'; END IF;
IF p_status NOT IN ('received','rejected') THEN RAISE EXCEPTION 'Invalid return status'; END IF;
SELECT * INTO o FROM public.orders WHERE id=p_order FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
arr:=CASE WHEN jsonb_typeof(o.data->'returns')='array' THEN o.data->'returns' ELSE '[]'::jsonb END;
SELECT t.r INTO target FROM jsonb_array_elements(arr) AS t(r) WHERE t.r->>'id'=p_return_id LIMIT 1;
IF target IS NULL THEN RAISE EXCEPTION 'Return not found'; END IF;
IF target->>'status'<>'requested' THEN RAISE EXCEPTION 'Only a requested return can be updated'; END IF;
IF p_status='received' AND coalesce(p_restock,false) THEN
  FOR it IN SELECT value FROM jsonb_array_elements(target->'items') LOOP
    UPDATE public.catalog SET stock=stock+(it->>'qty')::integer WHERE id=it->>'productId';
  END LOOP;
  restocked:=true;
END IF;
SELECT jsonb_agg(CASE WHEN t.r->>'id'=p_return_id THEN t.r||jsonb_build_object('status',p_status,'restocked',restocked,'resolvedAt',now()) ELSE t.r END ORDER BY t.n)
  INTO updated FROM jsonb_array_elements(arr) WITH ORDINALITY AS t(r,n);
UPDATE public.orders SET data=jsonb_set(data,'{returns}',updated) WHERE id=p_order RETURNING * INTO o;
RETURN o.data||jsonb_build_object('id',o.id,'createdAt',o.created_at);
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_set_return_status(text,text,text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_set_return_status(text,text,text,boolean) TO authenticated;

-- ---------------------------------------------------------------------------------------------
-- Refunds
-- ---------------------------------------------------------------------------------------------
-- Record money already returned to the customer. Allowed only once the order's money was collected
-- (paid online, or cash on delivery that has been delivered) and never above what is left to refund.
CREATE OR REPLACE FUNCTION public.admin_add_order_refund(p_order text, p_amount integer, p_method text, p_reference text DEFAULT NULL, p_note text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.orders; existing jsonb; refunded integer; total integer; collected boolean; refund jsonb;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Store owners only'; END IF;
IF p_amount IS NULL OR p_amount<1 THEN RAISE EXCEPTION 'Refund amount must be at least 1'; END IF;
IF p_method NOT IN ('razorpay','upi','bank','cash','other') THEN RAISE EXCEPTION 'Invalid refund method'; END IF;
SELECT * INTO o FROM public.orders WHERE id=p_order FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
collected:=(o.data->>'payment'='razorpay' AND o.data->>'paymentStatus'='paid')
        OR (o.data->>'payment'='cod' AND o.data->>'status'='Delivered');
IF NOT collected THEN RAISE EXCEPTION 'Money has not been collected for this order yet'; END IF;
existing:=CASE WHEN jsonb_typeof(o.data->'refunds')='array' THEN o.data->'refunds' ELSE '[]'::jsonb END;
SELECT coalesce(sum((r->>'amount')::integer),0) INTO refunded FROM jsonb_array_elements(existing) AS t(r);
total:=coalesce((o.data->>'total')::integer,0);
IF p_amount>total-refunded THEN RAISE EXCEPTION 'Refund is more than what is left to refund (%)', total-refunded; END IF;
refund:=jsonb_build_object('id','ref-'||substr(replace(gen_random_uuid()::text,'-',''),1,8),'date',now(),'amount',p_amount,'method',p_method,'reference',left(coalesce(p_reference,''),100),'note',left(coalesce(p_note,''),300));
UPDATE public.orders SET data=jsonb_set(data,'{refunds}',existing||jsonb_build_array(refund)) WHERE id=p_order RETURNING * INTO o;
RETURN o.data||jsonb_build_object('id',o.id,'createdAt',o.created_at);
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_add_order_refund(text,integer,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_add_order_refund(text,integer,text,text,text) TO authenticated;
