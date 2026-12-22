-- Put stock back when an order is cancelled (stock is taken when the order is placed, including
-- online orders still waiting for payment). Items already put back through a return are not counted twice.
-- If a cancelled order is moved back to an active status, the stock is taken again (never below zero).
-- Runs inside the database on every order update, so it also covers any future place that cancels orders.
-- Safe to run more than once.

CREATE OR REPLACE FUNCTION public.orders_restock_on_cancel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE it record; back integer;
BEGIN
IF coalesce(OLD.data->>'status','')<>'Cancelled' AND coalesce(NEW.data->>'status','')='Cancelled' THEN
  FOR it IN
    SELECT i->>'productId' AS pid, sum((i->>'qty')::integer) AS qty
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(NEW.data->'items')='array' THEN NEW.data->'items' ELSE '[]'::jsonb END) AS t(i)
    GROUP BY 1
  LOOP
    SELECT coalesce(sum((x->>'qty')::integer),0) INTO back
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(NEW.data->'returns')='array' THEN NEW.data->'returns' ELSE '[]'::jsonb END) AS r(rv),
         jsonb_array_elements(r.rv->'items') AS xi(x)
    WHERE r.rv->>'status'='received' AND (r.rv->>'restocked')::boolean AND x->>'productId'=it.pid;
    IF it.qty-back>0 THEN UPDATE public.catalog SET stock=stock+(it.qty-back) WHERE id=it.pid; END IF;
  END LOOP;
  NEW.data:=jsonb_set(NEW.data,'{stockReturned}','true'::jsonb);
ELSIF coalesce(OLD.data->>'status','')='Cancelled' AND coalesce(NEW.data->>'status','')<>'Cancelled' AND coalesce((OLD.data->>'stockReturned')::boolean,false) THEN
  FOR it IN
    SELECT i->>'productId' AS pid, sum((i->>'qty')::integer) AS qty
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(NEW.data->'items')='array' THEN NEW.data->'items' ELSE '[]'::jsonb END) AS t(i)
    GROUP BY 1
  LOOP
    UPDATE public.catalog SET stock=greatest(stock-it.qty,0) WHERE id=it.pid;
  END LOOP;
  NEW.data:=NEW.data-'stockReturned';
END IF;
RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS orders_restock_on_cancel ON public.orders;
CREATE TRIGGER orders_restock_on_cancel BEFORE UPDATE OF data ON public.orders FOR EACH ROW EXECUTE FUNCTION public.orders_restock_on_cancel();
