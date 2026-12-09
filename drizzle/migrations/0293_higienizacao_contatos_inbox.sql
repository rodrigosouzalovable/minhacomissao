CREATE TABLE public.higienizacao_contatos_inbox (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 cpf text NOT NULL,
 telefone text NOT NULL,
 telefone_sufixo text NOT NULL,
 credor text NOT NULL CHECK (credor IN ('UME','ODRES CRED')),
 status text NOT NULL CHECK (status IN ('confirmado','revisar')),
 motivo text NOT NULL,
 evidencia text NOT NULL DEFAULT '',
 origem text NOT NULL,
 instancia_id uuid,
 contato_id uuid,
 mensagem_id uuid,
 identificado_em timestamptz NOT NULL DEFAULT now(),
 criado_em timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id, cpf, telefone_sufixo, credor)
);
GRANT SELECT, INSERT, UPDATE ON public.higienizacao_contatos_inbox TO authenticated;
GRANT ALL ON public.higienizacao_contatos_inbox TO service_role;
ALTER TABLE public.higienizacao_contatos_inbox ENABLE ROW LEVEL SECURITY;
CREATE POLICY higienizacao_admin ON public.higienizacao_contatos_inbox FOR ALL TO authenticated USING (user_id = (SELECT auth.uid()) AND public.has_role((SELECT auth.uid()), 'admin'::public.app_role)) WITH CHECK (user_id = (SELECT auth.uid()) AND public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE INDEX higienizacao_owner_data ON public.higienizacao_contatos_inbox(user_id, identificado_em DESC, id);
CREATE INDEX higienizacao_owner_status ON public.higienizacao_contatos_inbox(user_id,status,credor);
COMMENT ON TABLE public.higienizacao_contatos_inbox IS 'Evidence-only contact hygiene register. Never removes suppression or automatically sends messages. Merchant mentions require review.';