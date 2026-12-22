CREATE OR REPLACE FUNCTION public.ume_aplicar_resposta_oficial(p_acordo_id uuid, p_admin uuid, p_customer_id text, p_resposta jsonb, p_quebrar boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE a public.acordos%ROWTYPE; pg public.pagamentos%ROWTYPE; item jsonb; rid text; pid text; n integer; nums integer[]:='{}'; ids text[]:='{}'; total numeric:=0;
BEGIN
 IF NOT public.has_role(p_admin,'admin'::public.app_role) THEN RAISE EXCEPTION 'Apenas administradores'; END IF;
 SELECT * INTO a FROM public.acordos WHERE id=p_acordo_id FOR UPDATE;
 IF NOT FOUND OR a.empresa NOT IN ('mundo_da_moda','odres_cred') OR a.status NOT IN ('ativo','quebrado') THEN RAISE EXCEPTION 'Acordo inválido'; END IF;
 rid:=p_resposta->>'renegotiationId';
 IF rid IS NULL OR rid !~ '^[0-9]{1,19}$' OR p_customer_id !~ '^[0-9]+$' OR (p_resposta->>'customerId' IS NOT NULL AND p_resposta->>'customerId'<>p_customer_id) THEN RAISE EXCEPTION 'Identificadores inválidos'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('ume-vinculo:'||rid,0));
 IF NOT EXISTS(SELECT 1 FROM public.ume_carteira_clientes c WHERE c.cpf=public.cpf_normalize(a.cliente_cpf) AND c.borrower_id=p_customer_id AND c.carteira=CASE a.empresa WHEN 'odres_cred' THEN '217490215' ELSE '201845262' END) THEN RAISE EXCEPTION 'Cliente ou credor não comprovado'; END IF;
 IF a.ume_renegotiation_id IS NOT NULL AND a.ume_renegotiation_id<>rid THEN RAISE EXCEPTION 'Acordo já vinculado a outro ID'; END IF;
 IF EXISTS(SELECT 1 FROM public.acordos WHERE id<>a.id AND ume_renegotiation_id=rid) THEN RAISE EXCEPTION 'ID já vinculado a outro acordo'; END IF;
 IF p_quebrar THEN
   IF a.ume_renegotiation_id IS DISTINCT FROM rid OR p_resposta->>'status' IS DISTINCT FROM 'DEFAULTED' THEN RAISE EXCEPTION 'Quebra oficial não comprovada'; END IF;
   UPDATE public.acordos SET status='quebrado',observacoes=concat_ws(E'\n',observacoes,'Quebra confirmada pela API UME em '||now()::text||' por '||p_admin::text) WHERE id=a.id;
 ELSE
   IF a.status<>'ativo' OR p_resposta->>'status' IS DISTINCT FROM 'DUE' OR jsonb_typeof(p_resposta->'payments') IS DISTINCT FROM 'array' OR jsonb_array_length(p_resposta->'payments')<>a.parcelas THEN RAISE EXCEPTION 'Agenda oficial inválida'; END IF;
   PERFORM 1 FROM public.pagamentos WHERE acordo_id=a.id ORDER BY numero_parcela FOR UPDATE;
   IF (SELECT count(*) FROM public.pagamentos WHERE acordo_id=a.id)<>a.parcelas THEN RAISE EXCEPTION 'Agenda local incompleta'; END IF;
   FOR item IN SELECT value FROM jsonb_array_elements(p_resposta->'payments') LOOP
     n:=(item->>'number')::integer; pid:=item->>'paymentId';
     IF n IS NULL OR n<1 OR n>a.parcelas OR n=ANY(nums) OR pid IS NULL OR pid !~ '^[0-9]{1,19}$' OR pid=ANY(ids) OR coalesce((item->>'isDownPayment')::boolean,false) THEN RAISE EXCEPTION 'Parcela oficial inválida'; END IF;
     SELECT * INTO pg FROM public.pagamentos WHERE acordo_id=a.id AND numero_parcela=n;
     IF NOT FOUND OR item->>'amount' IS NULL OR item->>'dueDate' IS NULL OR round(pg.valor_parcela,2)<>round((item->>'amount')::numeric,2) OR pg.data_prevista IS DISTINCT FROM (item->>'dueDate')::date OR (pg.ume_payment_id IS NOT NULL AND pg.ume_payment_id<>pid) THEN RAISE EXCEPTION 'Valor, vencimento ou ID diverge na parcela %',n; END IF;
     total:=total+pg.valor_parcela; nums:=array_append(nums,n); ids:=array_append(ids,pid);
   END LOOP;
   IF round(total,2)<>round(a.valor_total,2) THEN RAISE EXCEPTION 'Total local diverge'; END IF;
   UPDATE public.acordos SET ume_renegotiation_id=rid WHERE id=a.id;
   FOR item IN SELECT value FROM jsonb_array_elements(p_resposta->'payments') LOOP
     UPDATE public.pagamentos SET ume_payment_id=item->>'paymentId' WHERE acordo_id=a.id AND numero_parcela=(item->>'number')::integer;
   END LOOP;
 END IF;
 INSERT INTO public.ume_acordo_api_log(user_id,cpf,borrower_id,ambiente,acao,parcelas,primeiro_vencimento,desconto,juros,installment_ids,sucesso,resposta)
 VALUES(p_admin,public.cpf_normalize(a.cliente_cpf),p_customer_id,'prd',CASE WHEN p_quebrar THEN 'quebrar_oficial' ELSE 'vincular_oficial' END,a.parcelas,a.data_primeiro_pagamento,0,0,'{}',true,p_resposta);
 RETURN jsonb_build_object('confirmado',true,'renegotiationId',rid,'parcelas',a.parcelas,'total',a.valor_total,'status',CASE WHEN p_quebrar THEN 'quebrado' ELSE a.status END);
END $$;
REVOKE ALL ON FUNCTION public.ume_aplicar_resposta_oficial(uuid,uuid,text,jsonb,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ume_aplicar_resposta_oficial(uuid,uuid,text,jsonb,boolean) TO service_role;