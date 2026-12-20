-- Explicit manual binding from a successful, server-stored provider response.
CREATE INDEX IF NOT EXISTS idx_acordos_ume_renegotiation ON public.acordos(ume_renegotiation_id) WHERE ume_renegotiation_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.vincular_acordo_ume_legado(p_acordo_id uuid, p_renegociacao_id text, p_confirmar boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  a public.acordos%ROWTYPE;
  l public.ume_acordo_api_log%ROWTYPE;
  r jsonb; ps jsonb; item jsonb; mappings jsonb := '[]';
  rid text; pid text; num integer; valor numeric; total numeric := 0;
  pg public.pagamentos%ROWTYPE;
  n integer := 0; seen text[] := '{}'; numeros integer[] := '{}'; legacy boolean;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Apenas administradores podem vincular acordos.';
  END IF;
  IF p_renegociacao_id IS NULL OR p_renegociacao_id !~ '^[A-Za-z0-9_-]{1,100}$' THEN
    RAISE EXCEPTION 'Informe um ID de renegociação válido.';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('ume-vinculo:' || p_renegociacao_id, 0));
  SELECT * INTO a FROM public.acordos WHERE id=p_acordo_id FOR UPDATE;
  IF NOT FOUND OR a.status <> 'ativo' OR a.empresa NOT IN ('mundo_da_moda','odres_cred') THEN
    RAISE EXCEPTION 'Selecione um acordo ativo UME ou Odres Cred.';
  END IF;
  IF a.ume_renegotiation_id IS NOT NULL AND a.ume_renegotiation_id <> p_renegociacao_id THEN
    RAISE EXCEPTION 'Este acordo já está vinculado a outra renegociação.';
  END IF;
  -- The indexed CPF lookup is deliberately bounded to the source owner's history.
  SELECT * INTO l FROM public.ume_acordo_api_log
  WHERE cpf=public.cpf_normalize(a.cliente_cpf) AND user_id=a.user_id
    AND sucesso=true AND acao='efetivar' AND ambiente='prd'
    AND coalesce(resposta->>'renegotiationId', resposta->>'id')=p_renegociacao_id
    AND abs(extract(epoch FROM (criado_em-a.criado_em))) <= 300
  ORDER BY criado_em DESC LIMIT 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Não há resposta oficial comprovada deste acordo no histórico. O ID sozinho não permite importar parcelas; solicite à UME a consulta oficial por ID.';
  END IF;
  r := l.resposta;
  legacy := r->>'renegotiationId' IS NULL;
  rid := coalesce(r->>'renegotiationId', r->>'id');
  IF coalesce(r->>'borrowerId',r->>'customerId','') <> l.borrower_id
    OR NOT EXISTS(SELECT 1 FROM public.ume_carteira_clientes c
      WHERE c.cpf=l.cpf AND c.borrower_id=l.borrower_id
        AND c.carteira=CASE a.empresa WHEN 'odres_cred' THEN '217490215' ELSE '201845262' END)
    OR r->>'markedAsDefaultedAt' IS NOT NULL THEN
    RAISE EXCEPTION 'A resposta não comprova o cliente, credor ou acordo ativo.';
  END IF;
  ps := r->'payments';
  IF jsonb_typeof(ps) IS DISTINCT FROM 'array' OR jsonb_array_length(ps)<>a.parcelas THEN
    RAISE EXCEPTION 'A resposta oficial não contém todas as parcelas do acordo.';
  END IF;
  PERFORM 1 FROM public.pagamentos WHERE acordo_id=a.id ORDER BY numero_parcela FOR UPDATE;
  IF (SELECT count(*) FROM public.pagamentos WHERE acordo_id=a.id)<>a.parcelas THEN
    RAISE EXCEPTION 'A quantidade de parcelas local diverge da UME.';
  END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(ps) LOOP
    -- Legacy IDs are accepted only inside the original numbered payment with
    -- an explicit parent renegotiationId, never as a generic ID fallback.
    IF legacy AND item->>'renegotiationId' IS DISTINCT FROM rid THEN
      RAISE EXCEPTION 'Parcela sem vínculo oficial com esta renegociação.';
    END IF;
    num := (CASE WHEN legacy THEN item->>'order' ELSE item->>'number' END)::integer;
    pid := CASE WHEN legacy THEN item->>'id' ELSE item->>'paymentId' END;
    valor := (item->>'value')::numeric;
    IF num IS NULL OR num<1 OR num>a.parcelas OR pid IS NULL OR pid='' OR valor IS NULL OR valor<=0
      OR num=ANY(numeros) OR pid=ANY(seen) THEN
      RAISE EXCEPTION 'Identificadores ou valores oficiais incompletos ou repetidos.';
    END IF;
    SELECT * INTO pg FROM public.pagamentos WHERE acordo_id=a.id AND numero_parcela=num;
    IF pg.data_prevista IS NULL OR (item->>'dueDate') IS NULL
      OR pg.data_prevista<>(item->>'dueDate')::date OR abs(pg.valor_parcela-valor)>0.10
      OR (pg.ume_payment_id IS NOT NULL AND pg.ume_payment_id<>pid) THEN
      RAISE EXCEPTION 'Valor, vencimento ou código da parcela % diverge da UME. Nenhum dado foi alterado.',num;
    END IF;
    total := total+valor; n := n+1; seen := array_append(seen,pid); numeros := array_append(numeros,num);
    mappings := mappings || jsonb_build_array(jsonb_build_object('numero',num,'paymentId',pid,'valor',pg.valor_parcela,'vencimento',pg.data_prevista));
  END LOOP;
  IF abs(total-a.valor_total)>0.02 THEN
    RAISE EXCEPTION 'O total do acordo diverge da resposta oficial da UME.';
  END IF;
  IF EXISTS(SELECT 1 FROM public.acordos WHERE ume_renegotiation_id=rid AND id<>a.id) THEN
    RAISE EXCEPTION 'Esta renegociação já pertence a outro acordo local.';
  END IF;
  IF p_confirmar THEN
    UPDATE public.acordos SET ume_renegotiation_id=rid WHERE id=a.id;
    UPDATE public.pagamentos p SET ume_payment_id=m->>'paymentId'
      FROM jsonb_array_elements(mappings) m
      WHERE p.acordo_id=a.id AND p.numero_parcela=(m->>'numero')::integer;
    IF NOT EXISTS(SELECT 1 FROM public.ume_acordo_api_log WHERE cpf=l.cpf AND acao='vincular'
        AND resposta->>'acordoId'=a.id::text AND resposta->>'renegotiationId'=rid) THEN
      INSERT INTO public.ume_acordo_api_log(user_id,cpf,borrower_id,ambiente,acao,sucesso,resposta)
        VALUES(auth.uid(),l.cpf,l.borrower_id,'prd','vincular',true,
          jsonb_build_object('acordoId',a.id,'renegotiationId',rid,'fonteLogId',l.id,'parcelas',mappings));
    END IF;
  END IF;
  RETURN jsonb_build_object('confirmado',p_confirmar,'renegotiationId',rid,'cliente',a.cliente_nome,
    'total',a.valor_total,'parcelas',n,'pagamentos',mappings,'fonteLogId',l.id);
END $$;
REVOKE ALL ON FUNCTION public.vincular_acordo_ume_legado(uuid,text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.vincular_acordo_ume_legado(uuid,text,boolean) TO authenticated;
COMMENT ON FUNCTION public.vincular_acordo_ume_legado(uuid,text,boolean) IS 'Admin-only manual preview/binding from original successful provider evidence; preserves all financial fields.';