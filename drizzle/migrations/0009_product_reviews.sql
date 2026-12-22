-- Product reviews from verified buyers. Safe to run more than once.
-- A customer can review a product only after an order containing it was marked Delivered
-- (and not entirely returned). One review per customer per product; posting again edits it.
-- The table has no direct access: everything goes through the functions below, which check the caller.

CREATE TABLE IF NOT EXISTS public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL REFERENCES public.catalog(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id text,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 80),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 1000),
  author text NOT NULL DEFAULT 'Customer',
  hidden boolean NOT NULL DEFAULT false,
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, user_id)
);
CREATE INDEX IF NOT EXISTS product_reviews_product_idx ON public.product_reviews (product_id, hidden, rating);
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_reviews FROM PUBLIC, anon, authenticated;

-- Can this customer review this product, and with which order?
CREATE OR REPLACE FUNCTION public.review_order_for(p_user uuid, p_product text) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT o.id FROM public.orders o
  WHERE o.user_id=p_user AND o.data->>'status'='Delivered'
    AND coalesce((SELECT sum((i->>'qty')::integer) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(o.data->'items')='array' THEN o.data->'items' ELSE '[]'::jsonb END) AS t(i) WHERE i->>'productId'=p_product),0)
      > coalesce((SELECT sum((x->>'qty')::integer)
          FROM jsonb_array_elements(CASE WHEN jsonb_typeof(o.data->'returns')='array' THEN o.data->'returns' ELSE '[]'::jsonb END) AS r(rv),
               jsonb_array_elements(r.rv->'items') AS xi(x)
          WHERE r.rv->>'status'<>'rejected' AND x->>'productId'=p_product),0)
  ORDER BY o.created_at DESC LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.review_order_for(uuid,text) FROM PUBLIC, anon, authenticated;

-- "Asha Kumar" -> "Asha K."
CREATE OR REPLACE FUNCTION public.review_display_name(p_name text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN btrim(coalesce(p_name,''))='' THEN 'Customer'
    WHEN array_length(regexp_split_to_array(btrim(p_name),'\s+'),1)=1 THEN left(btrim(p_name),30)
    ELSE left((regexp_split_to_array(btrim(p_name),'\s+'))[1],30)||' '||upper(left((regexp_split_to_array(btrim(p_name),'\s+'))[array_length(regexp_split_to_array(btrim(p_name),'\s+'),1)],1))||'.'
  END;
$$;

CREATE OR REPLACE FUNCTION public.product_reviews(
  p_product text, p_rating integer DEFAULT NULL, p_sort text DEFAULT 'newest', p_limit integer DEFAULT 10, p_offset integer DEFAULT 0
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb; page_size integer; skip_rows integer; best_id uuid;
BEGIN
page_size:=least(greatest(coalesce(p_limit,10),0),50);
skip_rows:=greatest(coalesce(p_offset,0),0);
SELECT id INTO best_id FROM public.product_reviews WHERE product_id=p_product AND NOT hidden
  ORDER BY pinned DESC, (char_length(body)>0) DESC, rating DESC, char_length(body) DESC, created_at DESC LIMIT 1;
SELECT jsonb_build_object(
  'summary', (SELECT jsonb_build_object(
      'count', count(*),
      'average', coalesce(round(avg(rating)::numeric,1),0),
      'counts', jsonb_build_object('1',count(*) FILTER (WHERE rating=1),'2',count(*) FILTER (WHERE rating=2),'3',count(*) FILTER (WHERE rating=3),'4',count(*) FILTER (WHERE rating=4),'5',count(*) FILTER (WHERE rating=5)))
    FROM public.product_reviews WHERE product_id=p_product AND NOT hidden),
  'best', (SELECT jsonb_build_object('id',r.id,'rating',r.rating,'title',r.title,'body',r.body,'author',r.author,'createdAt',r.created_at,'pinned',r.pinned,'verified',true)
    FROM public.product_reviews r WHERE r.id=best_id),
  'total', (SELECT count(*) FROM public.product_reviews WHERE product_id=p_product AND NOT hidden AND (p_rating IS NULL OR rating=p_rating)),
  'rows', (SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id,'rating',x.rating,'title',x.title,'body',x.body,'author',x.author,'createdAt',x.created_at,'pinned',x.pinned,'verified',true,'isBest',x.id=best_id)
      ORDER BY CASE WHEN coalesce(p_sort,'newest')='highest' THEN x.rating END DESC NULLS LAST,
               CASE WHEN p_sort='lowest' THEN x.rating END ASC NULLS LAST, x.created_at DESC),'[]'::jsonb)
    FROM (SELECT * FROM public.product_reviews WHERE product_id=p_product AND NOT hidden AND (p_rating IS NULL OR rating=p_rating)
          ORDER BY CASE WHEN coalesce(p_sort,'newest')='highest' THEN rating END DESC NULLS LAST,
                   CASE WHEN p_sort='lowest' THEN rating END ASC NULLS LAST, created_at DESC
          LIMIT page_size OFFSET skip_rows) x)
) INTO result;
RETURN result;
END; $$;
REVOKE EXECUTE ON FUNCTION public.product_reviews(text,integer,text,integer,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.product_reviews(text,integer,text,integer,integer) TO anon, authenticated;

-- Average and count per product, for the small stars on product cards.
CREATE OR REPLACE FUNCTION public.product_rating_summaries() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT coalesce(jsonb_object_agg(product_id, jsonb_build_object('count',n,'average',avg_rating)),'{}'::jsonb)
  FROM (SELECT product_id, count(*) AS n, round(avg(rating)::numeric,1) AS avg_rating FROM public.product_reviews WHERE NOT hidden GROUP BY product_id) s;
$$;
REVOKE EXECUTE ON FUNCTION public.product_rating_summaries() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.product_rating_summaries() TO anon, authenticated;

-- The signed-in customer's own review of a product and whether they may write one.
CREATE OR REPLACE FUNCTION public.my_product_review(p_product text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.product_reviews;
BEGIN
IF auth.uid() IS NULL THEN RETURN jsonb_build_object('eligible',false,'review',NULL); END IF;
SELECT * INTO r FROM public.product_reviews WHERE product_id=p_product AND user_id=auth.uid();
RETURN jsonb_build_object(
  'eligible', public.review_order_for(auth.uid(),p_product) IS NOT NULL OR FOUND,
  'review', CASE WHEN FOUND THEN jsonb_build_object('id',r.id,'rating',r.rating,'title',r.title,'body',r.body,'hidden',r.hidden) ELSE NULL END);
END; $$;
REVOKE EXECUTE ON FUNCTION public.my_product_review(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_product_review(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_product_review(p_product text, p_rating integer, p_title text DEFAULT NULL, p_body text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE oid text; nm text; r public.product_reviews;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please sign in to write a review'; END IF;
IF p_rating IS NULL OR p_rating<1 OR p_rating>5 THEN RAISE EXCEPTION 'Choose a rating from 1 to 5 stars'; END IF;
IF char_length(coalesce(p_title,''))>80 THEN RAISE EXCEPTION 'The title is too long (80 characters at most)'; END IF;
IF char_length(coalesce(p_body,''))>1000 THEN RAISE EXCEPTION 'The review is too long (1000 characters at most)'; END IF;
oid:=public.review_order_for(auth.uid(),p_product);
IF oid IS NULL AND NOT EXISTS (SELECT 1 FROM public.product_reviews WHERE product_id=p_product AND user_id=auth.uid()) THEN
  RAISE EXCEPTION 'You can review a product after your order with it is delivered';
END IF;
SELECT coalesce(o.data->>'customerName', o.data->'address'->>'name') INTO nm FROM public.orders o WHERE o.id=coalesce(oid,(SELECT order_id FROM public.product_reviews WHERE product_id=p_product AND user_id=auth.uid()));
INSERT INTO public.product_reviews(product_id,user_id,order_id,rating,title,body,author)
VALUES (p_product,auth.uid(),oid,p_rating,btrim(coalesce(p_title,'')),btrim(coalesce(p_body,'')),public.review_display_name(nm))
ON CONFLICT (product_id,user_id) DO UPDATE SET rating=EXCLUDED.rating,title=EXCLUDED.title,body=EXCLUDED.body,updated_at=now()
RETURNING * INTO r;
RETURN jsonb_build_object('id',r.id,'rating',r.rating,'title',r.title,'body',r.body,'hidden',r.hidden);
END; $$;
REVOKE EXECUTE ON FUNCTION public.submit_product_review(text,integer,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_product_review(text,integer,text,text) TO authenticated;

-- Store owners
CREATE OR REPLACE FUNCTION public.admin_list_reviews(p_product text DEFAULT NULL, p_limit integer DEFAULT 50, p_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE page_size integer; skip_rows integer;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Store owners only'; END IF;
page_size:=least(greatest(coalesce(p_limit,50),0),200); skip_rows:=greatest(coalesce(p_offset,0),0);
RETURN jsonb_build_object(
  'total',(SELECT count(*) FROM public.product_reviews WHERE coalesce(p_product,'')='' OR product_id=p_product),
  'rows',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id,'productId',x.product_id,'productName',coalesce(c.name,x.product_id),'rating',x.rating,'title',x.title,'body',x.body,'author',x.author,'hidden',x.hidden,'pinned',x.pinned,'createdAt',x.created_at) ORDER BY x.created_at DESC),'[]'::jsonb)
    FROM (SELECT * FROM public.product_reviews WHERE coalesce(p_product,'')='' OR product_id=p_product ORDER BY created_at DESC LIMIT page_size OFFSET skip_rows) x
    LEFT JOIN public.catalog c ON c.id=x.product_id));
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_list_reviews(text,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_reviews(text,integer,integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_review(p_id uuid, p_hidden boolean, p_pinned boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.product_reviews;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Store owners only'; END IF;
SELECT * INTO r FROM public.product_reviews WHERE id=p_id FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Review not found'; END IF;
-- a hidden review cannot be the pinned best review; only one pinned review per product
IF coalesce(p_pinned,false) AND NOT coalesce(p_hidden,false) THEN
  UPDATE public.product_reviews SET pinned=false WHERE product_id=r.product_id AND id<>p_id AND pinned;
END IF;
UPDATE public.product_reviews SET hidden=coalesce(p_hidden,false), pinned=(coalesce(p_pinned,false) AND NOT coalesce(p_hidden,false)) WHERE id=p_id RETURNING * INTO r;
RETURN jsonb_build_object('id',r.id,'hidden',r.hidden,'pinned',r.pinned);
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_set_review(uuid,boolean,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_review(uuid,boolean,boolean) TO authenticated;
