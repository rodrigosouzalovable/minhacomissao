CREATE TABLE public.limpa_nome_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telefone text NOT NULL UNIQUE,
  enviado_em timestamptz,
  job_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX limpa_nome_leads_pend_idx ON public.limpa_nome_leads (created_at) WHERE enviado_em IS NULL;
CREATE INDEX limpa_nome_leads_sufixo_idx ON public.limpa_nome_leads (right(telefone, 8));
GRANT SELECT ON public.limpa_nome_leads TO authenticated;
GRANT ALL ON public.limpa_nome_leads TO service_role;
ALTER TABLE public.limpa_nome_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins veem leads limpa nome" ON public.limpa_nome_leads FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
INSERT INTO public.meta_inbox_folders (id, nome, cor, owner_id)
VALUES ('d1a7e3c2-6b4f-4e8a-9f21-3c5b7a9e0f14', 'LIMPA NOME', '#f59e0b', 'ee649720-b8ce-47a2-859e-100a3a9ae6bb')
ON CONFLICT (id) DO NOTHING;